"""Check numbers students see, using the actual delivered text and MathML.
Use independent Python summaries and SciPy distributions, never the lesson JS.
"""
from html import unescape
from itertools import permutations, product
from fractions import Fraction
import json
from math import ceil, comb, sqrt
from pathlib import Path
import re
from statistics import mean, median, stdev, pstdev, quantiles

import numpy as np
from scipy import stats

ROOT = Path(__file__).resolve().parent


def read(name):
    return (ROOT / 'dist' / name).read_text(encoding='utf-8')


def tex(markup):
    return ' '.join(unescape(s) for s in re.findall(
        r'<annotation encoding="application/x-tex">(.*?)</annotation>', markup, re.S))


def mixed(value):
    whole = int(value)
    part = Fraction(float(value)-whole).limit_denominator(20)
    assert np.isclose(whole+float(part),value)
    return rf'{whole}\tfrac{part.numerator}{part.denominator}'


def prose(markup):
    return unescape(re.sub(r'<[^>]*>', ' ', markup))


sources = {}
for file in json.loads((ROOT / 'src/lesson-roadmaps.json').read_text(encoding='utf-8')):
    page = read(file)
    config = json.loads(page.split('data-presentation-config>')[1].split('</script>')[0])
    for s in config['slides']:
        key = s.get('id', s['part']+'--'+s['kind'])
        # KaTeX replaces the plain line in the actual presentation.
        formula = tex(s['lineHtml']) if 'lineHtml' in s else s.get('line', '')
        if 'lineHtml' in s:
            assert formula, key
        for view, reading in s.get('readings', {}).items():
            sources[s['part']+'/'+view] = reading
        visual = s.get('visual', {})
        sources[key] = ' '.join([s['title'], s['context'], formula, *s.get('points', []),
                                  visual.get('read', ''), prose(visual.get('svg', ''))])
    for key, fig in re.findall(r'data-learning-figure="([^"]+)">(.*?)</figure>', page, re.S):
        sources['chart/'+key] = prose(fig)
guide = read('equation-guide.html')
for key, card in re.findall(r'<article class="equation-card" id="([^"]+)">(.*?)</article>', guide, re.S):
    text = prose(re.sub(r'<math\b.*?</math>', '', card, flags=re.S))
    sources[key] = tex(card)+' '+text
sources['tails'] = prose(guide.split('id="test-direction">')[-1].split('</section>')[0])
review = read('course-review.html')
for key, anchor in [('decision','worked'), ('threshold','threshold')]:
    section = review.split(f'id="{anchor}"')[1].split('</section>')[0]
    sources[key] = tex(section)+' '+prose(re.sub(r'<math\b.*?</math>', '', section, flags=re.S))
flight = review.split('id="flight-case"')[1].split('<p>Data from the')[0]
sources['flight'] = tex(flight)+' '+prose(flight)
checks = 0


def check(key, *values):
    global checks
    plain = sources[key].replace('−', '-').replace('{,}', '').replace(r'\$', '')
    for expected in values:
        # Check the stated precision, without accepting a shorter prefix.
        if isinstance(expected, tuple):
            x, digits = expected
            expected = format(x, f'.{digits}f')
        wanted = str(expected)
        pattern = r'(?<![\d.])'+re.escape(wanted)+r'(?!\d|\.\d)' if re.fullmatch(r'-?\d+(\.\d+)?', wanted) else re.escape(wanted)
        assert re.search(pattern, plain), (key, wanted, plain[:380])
        checks += 1


# Individual orders and complete files versus random samples.
orders = [18,22,24,25,28,30,32,35,38,42,46,200]
smaller = orders[:-1] + [50]
check('chart/case-median', sum(orders), mean(orders), int(median(orders)), sum(smaller), (mean(smaller),2))
assert median(orders) == median(smaller)
check('eq-mean', sum(orders), mean(orders))
q1, _, q3 = quantiles(orders, n=4, method='exclusive')
check('c1-quartile-interpolation', (q1,2), int(q3))
check('c1-quartiles-values', (q3-q1,2))
check('c1-quartiles-fence', (q3+1.5*(q3-q1),3))
check('c1-median-robust', (mean(orders)-mean(smaller),2), (mean(smaller),2))
a, b = [4,5,5,5,6], [1,2,5,8,9]
check('c1-squared-gaps', *(sum((x-mean(s))**2 for x in s) for s in [a,b]))
check('eq-sd', (stdev(a),2))
check('c1-late-bars', *[str(sum(x>6 for x in data))+' of 5' for data in [a,b]])
check('c1-sd-formula', *[(pstdev(data),2) for data in [a,b]])
check('c1-cv-formula', *[(100*pstdev(data)/mean(data),2) for data in [a,b]])
shop = [10]*4 + [30]
check('c1-order-z-scores', int(pstdev(shop)), ((10-mean(shop))/pstdev(shop),1))
check('c1-skew-formula', (stats.skew(shop),1))
check('c1-kurt-formula', (stats.kurtosis(shop,fisher=False),2))
check('c1-kurt-interpret', (stats.kurtosis(shop),2))
check('c1-skew-picture', mean(shop), mean([40-x for x in shop]))
ads, sales = [1,2,3,4,5], [4,7,6,4,9]
check('c1-paired-products', sum((x-mean(ads))*(y-mean(sales)) for x,y in zip(ads,sales)))
check('eq-correlation', (np.corrcoef(ads,sales)[0,1],2))
check('c1-corr-formula', (np.corrcoef(ads,sales)[0,1],4))
check('c1-cov-formula', (np.cov(ads,sales,ddof=0)[0,1],1))

# Count favorable outcomes in the group the question names.
check('prob-one-team', *[''.join(row) for row in permutations('ABC')])
die = set(range(1,7))
even, large = {d for d in die if d%2==0}, {d for d in die if d>3}
check('eq-union', rf'\frac{len(even|large)}{len(die)}')
check('eq-conditional', (100*15/40,1))
issues = 10000 // 100
tp, fp = issues * 90 // 100, (10000-issues) * 5 // 100
share = tp/(tp+fp)
check('chart/prob-step-5', tp, tp+fp, (100*share,1))
check('eq-bayes', tp, fp, (100*share,2))
check('prob-review-value', (50*share,2), (50*share-5,2))
check('prob-step-4--reason', ((tp+fp)/10000,4))
check('prob-step-5-apply', (100*(issues-tp)/(10000-tp-fp),3))
check('prob-base-rate-sensitivity', (100*450/(450+475),1))
check('prob-decision-threshold', int(100*5/50))
check('prob-odds--reason', (100*32/(32+24),1))
check('prob-step-6--reason', (100*(32*.8)/(32*.8+24*.4),1))
check('prob-step-6-apply', (100*(32*.2)/(32*.2+24*.6),1))

# Enumerating slots gives a second route to the moments and overload.
slots = [0,1,1,1,2,2,2,2,3,3]
check('c3-ten-slot-mean', sum(slots), mean(slots))
check('eq-expectation', mean(slots))
check('eq-variance', (mean(x*x for x in slots),2), (pstdev(slots)**2,2))
check('c3-weighted-gaps', *[(slots.count(x)/len(slots)*(x-mean(slots))**2,3) for x in range(4)])
check('c3-build-binomial', comb(12,3))
check('eq-binomial', (stats.binom.pmf(3,12,.25),4))
check('c3-hypergeom-formula', (stats.hypergeom.pmf(1,40,8,6),4))
check('c3-poisson-formula', (stats.poisson.pmf(3,2),4))
check('c3-poisson-subtotal', (stats.poisson.cdf(2,2),4))
check('c3-poisson-tail', (stats.poisson.sf(2,2),4))
check('c3-exp-wait', (stats.expon.sf(10,scale=10),4))
fills = stats.norm(loc=500,scale=4)
middle = fills.cdf(504)-fills.cdf(496)
check('c3-normal-z', (fills.cdf(496),4))
# Check every table entry in reading order, including the column offsets.
area_cells = [f'{stats.norm.cdf(z+offset):.4f}' for z in (1,1.2,1.9) for offset in (0,.03,.06)]
assert re.findall(r'0\.\d{4}',sources['chart/rv-step-7'])[:9] == area_cells
check('chart/rv-step-7', *area_cells, (stats.norm.sf(1),4))
check('c3-normal-interval', (round(stats.norm.cdf(1),4)-round(stats.norm.cdf(-1),4),4))
check('c3-normal-picture', (100*middle,2))
check('c3-normal-interval', (middle,4))
check('c3-quantile-formula', (fills.ppf(.95),2))
check('c3-quantile-picture', *[(v,2) for v in fills.ppf([.025,.95,.975])])
check('c3-quantile-central', *[(v,2) for v in fills.interval(.95)])
check('c3-capacity-cost', int(30*mean(max(0,x-2) for x in slots)))
check('c3-one-place', (mean(x>1 for x in slots),2), (mean(max(x-1,0) for x in slots),2))

# Populations, samples and repeated averages.
averages = [mean(pair) for pair in product([10,20,30],repeat=2)]
assert [averages.count(v) for v in range(10,31,5)] == [1,2,3,2,1]
check('sampling-two-spreads', rf'\frac{averages.count(30)}{len(averages)}')
check('sampling-four-times', (12**2/25,2), (12/sqrt(25),1))
check('eq-mean-se', (12/sqrt(25),1))
check('eq-rate-se', (sqrt(.3*.7/80),4))
check('eq-standard-mean', (abs(37-40)/12,2), ((37-40)/(12/sqrt(36)),1))
check('sampling-step-6-calculate', (stats.norm.cdf(37,loc=40,scale=12/6),4))
check('sampling-step-10-calculate', *[(12/sqrt(n),1) for n in [25,100]])
check('sampling-binomial-tail', (stats.norm.cdf(19.5,loc=24,scale=sqrt(80*.3*.7)),4))

# Intervals and rounding the required number of usable observations up.
z = stats.norm.ppf(.975)
check('estimation-why-196', (z,2), (z*18/9,2))
check('eq-known-interval', *[(72+d*z*18/9,2) for d in (-1,1)])
check('chart/estimation-step-6', *[(m+d*z*12/5,2) for m in (51,56) for d in (-1,1)])
t15 = stats.t.ppf(.975,15)
check('estimation-known-or-estimated', (z*2,2), (t15*2,2))
check('eq-mean-interval', *[(47+d*t15*8/4,2) for d in (-1,1)])
rate = 48/200
check('eq-rate-interval', *[(100*(rate+d*z*sqrt(rate*(1-rate)/200)),2) for d in (-1,1)])
wilson = stats.binomtest(48,200).proportion_ci(confidence_level=.95,method='wilson')
check('estimation-step-8-calculate', *[(100*step,2) for step in wilson])
check('estimation-rate-plan-calculate', *[ceil(z**2*p*(1-p)/.04**2) for p in [.24,.50]])
check('estimation-zero-buyers', (stats.binom.pmf(0,200,.01),3))
needed = ceil((z*18/3)**2)
check('estimation-rounding', *[(z*18/sqrt(n),3) for n in (needed-1,needed)])
assert z*18/sqrt(needed-1) > 3 >= z*18/sqrt(needed)

# Direction, errors and uncertainty with known versus estimated scales.
z_obs = (52-50)/(8/sqrt(64))
right = stats.norm.sf(z_obs)
critical = stats.norm.ppf(.95)
boundary = 50 + critical * 8/sqrt(64)
miss = stats.norm.cdf(boundary,loc=52,scale=8/sqrt(64))
check('tails', (2*right,4), (right,4), (1-right,4))
check('eq-z-test', (right,4))
check('chart/hypothesis-step-2', round(1000*miss), round(1000*(1-miss)), 950, 50)
check('hypothesis-power-work', (miss,3), (1-miss,3))
check('hypothesis-statistic-work', (boundary,5))
check('hypothesis-p-versus-alpha', (100*right,2), (100*(1-miss),1))
check('hypothesis-step-3-work', (right,5))
check('eq-t-test', (stats.t.sf((52-50)/(4/4),15),3))
check('hypothesis-match-tails', (52-stats.t.ppf(.95,15),2), (52-t15,2))
test_z = (66/200-.25)/sqrt(.25*.75/200)
check('eq-rate-test', (test_z,2))
check('hypothesis-step-6-work', (test_z,3))
v_a, v_b = 6**2/24, 9**2/30
df = (v_a+v_b)**2/(v_a**2/23 + v_b**2/29)
limits = stats.t.interval(.95,df,loc=28-31,scale=sqrt(v_a+v_b))
check('hypothesis-welch-interval', (df,2), *[(v,2) for v in limits])
changes = [3,4,0,5,4,1,3,4]
paired = stats.ttest_1samp(changes,0)
check('hypothesis-paired-variation', (stats.sem(changes),3))
check('hypothesis-paired-result', (paired.statistic,2), (paired.pvalue,5))
pooled = (84+60)/800
se = sqrt(pooled*(1-pooled)*2/400)
a_rate, b_rate = 84/400, 60/400
check('hypothesis-relative-change', (a_rate,2), (b_rate,2), (a_rate-b_rate,2),
      ((a_rate-b_rate)/b_rate,2), (100*(a_rate-b_rate)/b_rate,0))
check('hypothesis-pooled-rate', (se,5), ((84/400-60/400)/se,2))

check('hypothesis-step-11-work', ((6/4)**2,2), (2*stats.f.sf((6/4)**2,20,24),4))
check('hypothesis-tools-work', (stats.t.sf(2,15),5), (2*stats.t.sf(2,15),5))

# The same means can give a different test if the noise changes.
groups = np.array([20,24,27])[:,None]+np.array([-2,0,0,2])
one = stats.f_oneway(*groups)
noisy = stats.f_oneway(*(2*groups-groups.mean(axis=1,keepdims=True)))
within = ((groups-groups.mean(axis=1,keepdims=True))**2).sum()
between = ((groups.mean(axis=1)-groups.mean())**2).sum()*4
assert np.isclose(between+within, ((groups-groups.mean())**2).sum())
for key in ['eq-anova-split','anova-step-3--core']:
    check(key, mixed(between+within), mixed(between), int(within))
check('anova-mean-squares--core', mixed(between/2), mixed(within/9))
check('anova-effect-size', (100*between/(between+within),1))
check('eq-anova-f', (one.statistic,1))
check('anova-step-5--core', (one.pvalue,6))
check('anova-step-5-apply', (noisy.statistic,3), (noisy.pvalue,4))
t_adjusted = stats.t.isf(.05/(2*comb(3,2)),9)
margin = t_adjusted * sqrt(within/9 * (1/4+1/4))
check('anova-pair-margin', (t_adjusted,4), (margin,3))
check('anova-comparisons--core', (4-margin,3), (4+margin,3))
cell = np.array([[20,24],[26,38]])
interaction = np.diff(cell[:,1]-cell[:,0])[0]
offsets = cell - cell.mean(axis=0) - cell.mean(axis=1,keepdims=True) + cell.mean()
check('eq-interaction', interaction)
check('anova-weighted-policy', int(np.average(cell[:,1]-cell[:,0],weights=[.75,.25])))
check('anova-interaction-test', (interaction/sqrt(4*4/3),2))
check('anova-cell-versus-contrast', int(offsets[1,1]-offsets[1,0]), interaction)
mse = 4
check('anova-step-11--core', *(int(round(6*((cell.mean(axis=a)-cell.mean())**2).sum()/mse)) for a in [0,1]),
      int(3*(offsets**2).sum()/mse))

# Refit the eight market-weeks. The hypothetical later week cannot enter
# either the fit or the constant baseline.
x = np.arange(1,9)
y = np.array([11,12,16,15,19,20,23,24])
fit = stats.linregress(x,y)
predict = lambda point: fit.intercept + point*fit.slope
errors = y - predict(x)
residual_sd = sqrt(errors @ errors/(len(x)-2))
critical = stats.t.ppf(.975,len(x)-2)
check('eq-line',(fit.intercept,2),(fit.slope,2),(predict(4.5),1))
check('regression-step-2-work',(fit.intercept,4),(fit.slope,4),(10*fit.slope,2))
check('regression-example-residual',(10*errors[2],2))
check('regression-first-row', ((x[0]-x.mean())**2,2), ((x[0]-x.mean())*(y[0]-y.mean()),2))
check('regression-noise-work',(residual_sd,3))
check('eq-residual',(10*predict(3),2),(10*errors[2],2))
check('chart/regression-step-3',(10*errors[2],2),(10*errors[3],2))
check('regression-step-8-work',*[(fit.slope+d*critical*fit.stderr,4) for d in (-1,1)])
check('regression-step-11-work',(fit.pvalue,8))
check('eq-r-squared',(fit.rvalue,3),(100*fit.rvalue**2,2))
forecast = predict(6)*10
check('regression-freeze-forecast',(forecast,2))
check('regression-score-forecast',(180-forecast,2),int(180-10*y.mean()))
for target,extra in [('mean',0),('new-week',1)]:
    target_se = residual_sd*sqrt(extra+1/len(x))
    check('regression-'+target+'-margin',(target_se,3),(critical*10*target_se,2))
    check('regression-step-'+str(12+extra)+'-work',
          *[(predict(4.5)+d*critical*target_se,2) for d in (-1,1)])
check('regression-causal-check',(100/6,2),ceil(100/6))

late = 25/100
se = sqrt(late*(1-late)/100)
check('decision', (se*100,2), *[(100*(late+d*z*se),1) for d in (-1,1)])
se0 = sqrt(.2*(1-.2)/100)
observed = (late-.2)/se0
tail = stats.norm.sf(observed)
assert tail > .05
check('threshold',(se0,2),(observed,2),(tail,3),(100*tail,1),'exceeds 5%')
# Hold December out, as a student would. Score both forecasts in passenger thousands.
traffic = np.array([int(v) for v in re.findall(r'<td>(\d+)</td>',flight.split('</table>')[0])])
assert traffic.tolist() == [112,118,132,129,121,135,148]
gap = np.diff(traffic).mean()
trend = int(traffic[-1]+(12-len(traffic))*gap)
actual = int(re.search(r'December recorded <strong>(\d+) thousand',flight)[1])
assert actual == 118
check('flight',rf'\frac{{{traffic[-1]}-{traffic[0]}}}{{{len(traffic)-1}}}={int(gap)}',
      f'{traffic[-1]}+{12-len(traffic)}({int(gap)})={trend}',actual-trend,actual-traffic[-1])
# Changing a control also changes the short interpretation on the slide.
# Check the selected values independently, even if another state is correct.
check('prob-step-3/express',(100*15/40,1))
check('prob-step-3/ontime',(100*15/35,2))
check('prob-step-3/joint',(100*15/80,2))
for i in (1,2):
    odds = (40/60)*2**i
    check('prob-step-6/'+str(i),(100*odds/(1+odds),2))
for n in (36,144):
    check('sampling-step-6/'+str(n),(100*stats.norm.cdf(37,40,12/sqrt(n)),2))
for sd in (8,16):
    check('sampling-student/'+str(sd),(100*stats.t.cdf((47-50)/(sd/4),15),2))
for level in (95,99):
    mult = stats.norm.ppf(.5+level/200)
    check('estimation-step-5/'+str(level),*[(72+d*mult*18/9,2) for d in (-1,1)])
check('estimation-step-7/t',*[(47+d*t15*8/4,2) for d in (-1,1)])
check('estimation-step-8/0',(100*stats.binomtest(0,200).proportion_ci(method='wilson').high,2))
for state, n in [('baseline',25), ('simulate',25), ('larger',100)]:
    check('sampling-step-10/'+state,n,(12/sqrt(n),1))
check('estimation-step-9/1.5',needed,ceil((z*18/1.5)**2))
for n in (64,128):
    cutoff = 50 + stats.norm.ppf(.95)*8/sqrt(n)
    check('hypothesis-power/'+str(n),(100*stats.norm.sf(cutoff,52,8/sqrt(n)),1))
for tail, value in [('greater',right),('two',2*right),('less',1-right)]:
    check('hypothesis-step-3/'+tail,(100*value,2))
check('hypothesis-student/z',(2*right,4))
check('hypothesis-student/t',(t15,3),(2*stats.t.sf(2,15),3))
check('hypothesis-step-5/two',*[(52+d*t15,2) for d in (-1,1)])
check('hypothesis-step-5/one',(52-stats.t.ppf(.95,15),2))
check('hypothesis-step-6/observed',(test_z,2),(stats.norm.sf(test_z),4))
check('hypothesis-step-8/welch',*[(v,2) for v in limits])
for name,n in [('original',400),('double',800)]:
    check('hypothesis-step-10/'+name,(100*sqrt(pooled*(1-pooled)*2/n),2))
check('hypothesis-step-11/original',((6/4)**2,2),(2*stats.f.sf((6/4)**2,20,24),3))
check('hypothesis-step-11/swap',((4/6)**2,2))
check('anova-step-2/equal',(groups.mean(),2))
check('anova-step-2/weighted',(np.average(groups.mean(axis=1),weights=[2,4,6]),2))
check('anova-step-5/original',(100*one.pvalue,3),(one.statistic,1))
check('anova-step-5/noise',(100*noisy.pvalue,2),(noisy.statistic,3))
check('regression-step-2/slope',(fit.slope,2),round(10*fit.slope))
check('regression-step-3/line',int(sum((y-y.mean())**2)),(errors @ errors,2))
check('regression-step-7/misses',round(10*errors[2]))
check('regression-step-8/original',*[(10*(fit.slope+d*critical*fit.stderr),1) for d in (-1,1)])
check('regression-step-9/line',(errors @ errors,2),(sum((predict(x)-y.mean())**2),2))
check('regression-step-10/original',(100*fit.rvalue**2,2))
for target, spend, extra in [('12/center',4.5,0),('12/edge',8,0),('13/both',4.5,1)]:
    spread = residual_sd*sqrt(extra+1/len(x)+(spend-x.mean())**2/((x-x.mean())**2).sum())
    ends = [10*(predict(spend)+d*critical*spread) for d in (-1,1)]
    check('regression-step-'+target,*[f'{v:.1f}'.removesuffix('.0') for v in ends])

print(f'Checked {checks} numerical results and outcomes against independently calculated values.')
