"""Verify the packaged source bytes, catalog completeness and every source pointer.

One corpus is packaged: 1000 v2 method cards (explicit `M####` IDs,
`### M0001 — Title`, nine mechanism fields without external `Fontes` links).
Nothing here is hardcoded to a count: the manifest declares the corpus, the ids and
the source file, and this verifier fails loudly when a corpus is missing a rule.
Digests and slices are checked over canonical LF text so Windows CRLF checkouts
verify identically to LF checkouts.
"""
import hashlib
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]

# One entry per corpus id declared in the manifest. `heading` must capture
# (id, title); `fields` is the exact labeled-field set of that layer.
CORPUS_RULES = {
    'methods-v2': {
        'heading': r'^###\s+(M\d{4})\s+[—–-]\s+([^\r\n]+)',
        'id_pattern': r'M\d{4}',
        'fields': {
            'Classe', 'Mecanismo (por que funciona)', 'Pré-condições',
            'Como reconhecer alvos', 'Procedimento de teste',
            'Confirmação / falso positivo', 'Demonstração de impacto (segura)',
            'Variantes', 'Remediação',
        },
    },
}


def check(condition, message):
    if not condition:
        raise ValueError(message)


def canonical_lf(raw):
    return raw.decode('utf-8-sig').replace('\r\n', '\n').replace('\r', '\n')


def rule_for(corpus_id):
    rule = CORPUS_RULES.get(corpus_id)
    check(rule is not None,
          f'Corpus {corpus_id!r} has no verification rule; add it to CORPUS_RULES '
          f'instead of shipping a layer that is never checked')
    return rule


def verify():
    manifest = json.loads((BASE/'references/corpus-manifest.json').read_text(encoding='utf-8'))
    catalog_text = canonical_lf((BASE/'references/catalog.json').read_bytes())
    check(hashlib.sha256(catalog_text.encode('utf-8')).hexdigest() == manifest['catalog_sha256'],
          'Catalog hash mismatch')
    cards = json.loads(catalog_text)

    corpora = manifest['corpora']
    check(bool(corpora), 'Manifest declares no corpora')
    declared_ids = []
    rules = {}
    for corpus in corpora:
        rules[corpus['id']] = rule_for(corpus['id'])
        check(corpus['count'] == len(corpus['ids']),
              f'Corpus {corpus["id"]}: count does not match its id list')
        declared_ids.extend(corpus['ids'])
    check(len(declared_ids) == len(set(declared_ids)),
          'An ID is declared by more than one corpus')
    check([c['id'] for c in cards] == declared_ids,
          'Catalog IDs are missing, duplicated or out of the declared corpus order')
    check(len(cards) == manifest['cards'],
          f'Manifest declares {manifest["cards"]} cards, catalog has {len(cards)}')

    membership = {cid: set(c['ids']) for cid, c in ((c['id'], c) for c in corpora)}
    for card in cards:
        corpus_id = card.get('corpus')
        check(corpus_id in membership, f'Card {card["id"]} has no declared corpus')
        check(card['id'] in membership[corpus_id],
              f'Card {card["id"]} is not listed in corpus {corpus_id}')
        check(re.fullmatch(rules[corpus_id]['id_pattern'], str(card['id'])) is not None,
              f'Card {card["id"]} does not follow the ID pattern of corpus {corpus_id}')

    sources = {}
    for item in manifest['sources']:
        path = (BASE/'references/sources'/item['file']).resolve()
        check(path.is_relative_to((BASE/'references/sources').resolve()), 'Invalid source path')
        text = canonical_lf(path.read_bytes())
        encoded = text.encode('utf-8')
        check(len(encoded) == item['bytes'], f'Source size mismatch: {item["file"]}')
        check(hashlib.sha256(encoded).hexdigest() == item['sha256'], f'Source hash mismatch: {item["file"]}')
        corpus_id = item['corpus']
        rule = rule_for(corpus_id)
        found = re.findall(rule['heading'], text, re.M)
        check(len(found) == item['cards'],
              f'Source card count mismatch: {item["file"]} (found {len(found)}, manifest {item["cards"]})')
        sources[item['file']] = (text.splitlines(keepends=True), item, rule)

    check(len(sources) == len(manifest['sources']), 'Source file list mismatch')
    check(sum(s[1]['cards'] for s in sources.values()) == manifest['cards'],
          'Sources do not account for every declared card')

    per_corpus = {cid: {'cards': 0, 'sources': 0, 'fields': 0} for cid in membership}
    for card in cards:
        lines, source, rule = sources[card['source_file']]
        check(card['source_sha256'] == source['sha256'], f'Source digest mismatch: {card["id"]}')
        start, end = card['source_start_line'], card['source_end_line']
        check(1 <= start <= end <= len(lines), f'Invalid source range: {card["id"]}')
        body = ''.join(lines[start-1:end]).rstrip()
        check(body == card['body'], f'Source pointer/body mismatch: {card["id"]}')
        expected_fields = rule['fields']
        check(set(card['fields']) == expected_fields,
              f'Field schema mismatch: {card["id"]} '
              f'(absent: {sorted(expected_fields - set(card["fields"]))}, '
              f'extra: {sorted(set(card["fields"]) - expected_fields)})')
        check(all(card['fields'][f] for f in expected_fields), f'Empty field: {card["id"]}')
        check('Fontes' not in card['fields'] and '**Fontes:**' not in body,
              f'External source links block still present: {card["id"]}')
        check(not re.search(r'^\s*-\s*https?://', body, re.M),
              f'Source URL list still present: {card["id"]}')
        heading = re.match(rule['heading'], body)
        check(heading is not None and str(heading[1]) == str(card['id'])
              and heading[2].strip() == card['title'], f'Heading mismatch: {card["id"]}')
        check(not re.search(r'^#{1,2}\s|^<a\s+id=', body, re.M), f'Unexpected section boundary: {card["id"]}')
        stats = per_corpus[card['corpus']]
        stats['cards'] += 1
        stats['fields'] += len(expected_fields)

    for name, (_, item, _) in sources.items():
        per_corpus[item['corpus']]['sources'] += 1
    for corpus_id, stats in per_corpus.items():
        check(stats['cards'] == membership[corpus_id].__len__(),
              f'Corpus {corpus_id}: catalog cards do not match its declared id count')

    return dict(
        corpora={cid: dict(cards=s['cards'], sources=s['sources'], labeled_fields=s['fields'])
                 for cid, s in per_corpus.items()},
        cards=len(cards),
        sources=len(sources),
        source_bytes=sum(s[1]['bytes'] for s in sources.values()),
        source_hashes_verified=len(sources),
        source_ranges_verified=len(cards),
        labeled_fields_preserved=sum(len(c['fields']) for c in cards),
        external_source_claims_verified=False,
    )


if __name__ == '__main__':
    print(json.dumps(verify(), ensure_ascii=False, indent=2))
