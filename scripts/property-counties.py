"""Builds src/data/property-counties.js from the Census ACS 5-year summary files (run once a year, in December).

Usage: python3 scripts/property-counties.py DIR   (DIR holds the four files below)
https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/
  data/5YRData/acsdt5y2024-b25103.dat (median real estate taxes), -b25077.dat (median home value), -b25003.dat (tenure)
  documentation/Geos20245YR.txt
"""
import collections, json, pathlib, re, sys

d = pathlib.Path(sys.argv[1])
PRE = '0500000US'

def col(table, name):
    out = {}
    with open(d / f'acsdt5y2024-{table}.dat') as f:
        i = f.readline().rstrip('\n').split('|').index(name)
        for line in f:
            if line.startswith(PRE):
                c = line.rstrip('\n').split('|')
                if c[i] and int(c[i]) > 0:
                    out[c[0]] = int(c[i])
    return out

tax, value, owners = col('b25103', 'B25103_E001'), col('b25077', 'B25077_E001'), col('b25003', 'B25003_E002')
states = collections.defaultdict(list)
with open(d / 'Geos20245YR.txt', encoding='latin-1') as f:
    head = f.readline().rstrip('\n').split('|')
    g, n = head.index('GEO_ID'), head.index('NAME')
    for line in f:
        c = line.rstrip('\n').split('|')
        if not c[g].startswith(PRE):
            continue
        k = c[g]
        county, state = c[n].rsplit(', ', 1)
        slug = 'washington-dc' if state == 'District of Columbia' else re.sub(r'[^a-z]+', '-', state.lower())
        if state != 'Puerto Rico' and k in tax and k in value and k in owners:
            states[slug].append([county, tax[k], value[k], owners[k]])

rate = lambda c: c[1] / c[2]
out = {}
for slug, cs in sorted(states.items()):
    if len(cs) < 2:
        continue
    big = sorted(cs, key=lambda c: -c[3])[:10]
    solid = [c for c in cs if c[3] >= 5000]          # small counties have wide margins of error
    capped = any(c[1] > 10000 for c in cs)           # the Census reports medians above $10,000 only as "$10,000+"
    entry = {'big': [c[:3] for c in big]}
    if len(solid) >= 5:
        entry['low'] = min(solid, key=rate)[:3]
        if not capped:
            entry['high'] = max(solid, key=rate)[:3]
    out[slug] = entry

body = ',\n'.join(f"  {json.dumps(s)}: {json.dumps(e, ensure_ascii=False)}" for s, e in out.items())
pathlib.Path('src/data/property-counties.js').write_text(f"""// Property tax by county: [county, median yearly property tax, median home value]. Written by scripts/property-counties.py.
// big: the 10 counties with the most owner-occupied homes. high / low: highest and lowest tax as a share of value,
// among counties with 5,000+ owner-occupied homes. A tax of 10001 means "more than $10,000" (the Census does not publish
// higher medians), so states with such counties have no "high".
export const COUNTY_SOURCE = 'U.S. Census Bureau, American Community Survey 2020–2024 5-year estimates, tables B25103 and B25077';
export const PROPERTY_COUNTIES = {{
{body},
}};
""")
print(len(out), 'states;', sum('high' in e for e in out.values()), 'with a highest county')
