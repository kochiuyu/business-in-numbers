'use strict';

// Use the same static diagrams and tables in the
// reading path, the presentation and the printed handout. No chart needs JS.
function table(columns, rows) {
  const heads = columns.map(s => '<th scope="col">' + s + '</th>').join('');
  const body = rows.map(([name, ...values]) => {
    if (values.length + 1 !== columns.length) throw Error('Inconsistent comparison table');
    return '<tr><th scope="row">' + name + '</th>' +
      values.map(v => '<td>' + v + '</td>').join('') + '</tr>';
  }).join('');
  return '<table><thead><tr>' + heads + '</tr></thead><tbody>' + body + '</tbody></table>';
}
const leaf = '#185642', rust = '#9b4220', ink = '#173f36', rule = '#92aa9b';
const line = (a,b,c,d,stroke=rule,w=1,attrs='') =>
  `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${stroke}" stroke-width="${w}" ${attrs}/>`;
const dot = (x,y,color=leaf,r=4) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${color}"/>`;
const label = (x,y,s,anchor='middle',color=ink) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}">${s}</text>`;
function plot(height, title, body) {
  return `<svg viewBox="0 0 320 ${height}" role="img" aria-label="${title}" focusable="false">${body}</svg>`;
}
function alerts() {
  // The scale for these two bars is the fraction of each named group.
  return plot(111, 'Among 100 issues, 90 are flagged, or 90%. Among 585 alerts, 90 are issues, or 15.4%.',
    [[100,'Start with issues',leaf],[585,'Start with alerts',rust]].map(([n,name,col],i) => {
      const y = 18 + i * 56;
      return label(5,y,name,'start') + label(315,y,'90 / '+n+'   ·   '+(i?'15.4%':'90%'),'end',col) +
        line(5,y+16,315,y+16,'#dde7dc',12) + line(5,y+16,5+310*90/n,y+16,col,12);
    }).join(''));
}
function samples() {
  const x = value => 132 + 8.5*(value-10);
  let body = '';
  for (const [caption, y, values, color] of [
    ['Population',29,[10,20,30],leaf],
    ['One sample',64,[10,30],rust],
    ['Pair averages',118,[10,15,15,20,20,20,25,25,30],leaf]
  ]) {
    body += label(1,y-3,caption,'start') + line(120,y+5,313,y+5);
    const counts = new Map();
    for (const value of values) {
      const past = counts.get(value) || 0;
      body += dot(x(value),y-2-10*past,color,4);
      counts.set(value,past+1);
    }
  }
  for(const value of [10,15,20,25,30]) body+=label(x(value),141,'$'+value);
  return plot(146,'Three equally likely credit values of $10, $20 and $30. A sample consists of $10 and $30. Across all nine ordered pairs, the five possible averages of $10, $15, $20, $25 and $30 occur 1, 2, 3, 2 and 1 times.',body);
}
function intervals() {
  const x = dollar => 18 + 282*(dollar-44)/18;
  const margin = 1.959963984540054 * 12 / 5;
  let body = line(x(50),20,x(50),109,ink,1.5,'stroke-dasharray="3 2"') +
    label(x(50),14,'Fixed mean $50');
  for (const [mean,y,color,word] of [[51,52,leaf,'Covers'],[56,101,rust,'Misses']]) {
    body += label(4,y-18,word,'start',color) + label(316,y-18,
      '$'+(mean-margin).toFixed(2)+' to $'+(mean+margin).toFixed(2),'end') +
      line(x(mean-margin),y,x(mean+margin),y,color,3) + dot(x(mean),y,color);
    for (const a of [-1,1]) body += line(x(mean+a*margin),y-6,x(mean+a*margin),y+6,color,1.6);
  }
  body += line(x(44),115,x(62),115);
  for (const a of [44,48,52,56,60]) body += line(x(a),115,x(a),119) + label(x(a),132,'$'+a);
  return plot(136,'Intervals for two hypothetical samples. Mean $51 gives $46.30 to $55.70, covering $50. Mean $56 gives $51.30 to $60.70, missing $50.',body);
}
function packing() {
  const x = value => 35 + (value-14)*15.2;
  let body='';
  for (const [i,mean] of [20,24,27].entries()) {
    const y = 30+i*43;
    body += label(2,y+7,'ABC'[i],'start') + line(x(15),y,x(32),y) +
      line(x(mean),y-15,x(mean),y+15,ink,1,'stroke-dasharray="2 2"');
    for (const [dir,spread,color] of [[-1,2,leaf],[1,4,rust]]) {
      body += line(x(mean-spread),y+dir*8,x(mean+spread),y+dir*8,color,1.5);
      for(const a of [-1,1]) body+=dot(x(mean+a*spread),y+dir*8,color,3);
      // Each row has four observations. The two at the mean stack vertically.
      for(const j of [4,12]) body+=dot(x(mean),y+dir*j,color,2.7);
    }
  }
  for(let v=16;v<=32;v+=4) body+=label(x(v),149,String(v));
  body+=label(174,165,'Minutes');
  return plot(171,'Each process has four orders. Averages A 20, B 24 and C 27 minutes. In each pair, upper times lie at the mean twice and two minutes either side. Lower times lie at the mean twice and four minutes either side.',body);
}
function residuals() {
  // Keep y in orders here. The original model was fitted in tens of orders.
  const y = orders => 125-(orders-140)*2.8;
  const fit = week => 10*(247/28+(27/14)*week);
  const x = week => 64 + (week-2.8)*135;
  let body = '';
  for (const n of [140,150,160,170]) body+=line(42,y(n),274,y(n))+label(34,y(n)+4,n,'end');
  body += line(x(2.8),y(fit(2.8)),x(4.2),y(fit(4.2)),leaf,2.5);
  for (const [week,actual] of [[3,160],[4,150]]) {
    const miss = actual-fit(week);
    body+=line(x(week),y(fit(week)),x(week),y(actual),rust,2.5,'stroke-dasharray="4 2"')+
      dot(x(week),y(actual),rust,4)+dot(x(week),y(fit(week)),leaf,3)+
      label(x(week)+8,y(actual)+(miss>0?-4:11),(miss>0?'+':'−')+Math.abs(miss).toFixed(2),'start',rust)+
      label(x(week),143,'$'+week+'00');
  }
  return plot(171,'Orders versus spend. At $300 the actual 160 orders were 13.93 above the fitted line. At $400 the actual 150 orders were 15.36 below it.',
    label(2,17,'Orders','start')+label(315,17,'Fitted line','end',leaf)+label(160,165,'Advertising spend')+body);
}
// Classes 1 and 3 also teach with plots which already exist in the long
// reading steps. Redraw these on a single slide scale, with no pan or legend.
function deliveries() {
  const x = days => 40+30*(days-1);
  let body = line(x(6),23,x(6),116,ink,1.3,'stroke-dasharray="4 3"')+
    label(x(6),15,'Day 6 limit');
  for (const [index,days] of [[4,5,5,5,6],[1,2,5,8,9]].entries()) {
    const y = 60 + 54*index, counts = new Map();
    body+=label(10,y-3,'AB'[index])+line(30,y,290,y);
    for (const d of days) {
      const past = counts.get(d)||0;
      body+=dot(x(d),y-6-11*past,d>6?rust:leaf);
      counts.set(d,past+1);
    }
  }
  for(let d=1;d<=9;d++) body+=label(x(d),133,d);
  return plot(156,'Delivery times in days. Supplier A has 4, 5, 5, 5 and 6. Supplier B has 1, 2, 5, 8 and 9. Only B has any deliveries beyond day six.',body+label(160,152,'Delivery time in days'));
}
function skewness() {
  const x = dollars => 60+11*(dollars-10);
  let body = '';
  for(const [i,mean] of [14,26].entries()){
    const y = 65+i*66, left=i?1:4;
    body+=line(44,y,296,y)+line(x(mean),y-47,x(mean),y,ink,1.4,'stroke-dasharray="4 3"');
    body+=label(x(mean)+(i?-7:7),y-34,'Mean $'+mean,i?'end':'start');
    for(const [cost,n] of [[10,left],[30,5-left]]){
      for(let k=0;k<n;k++) body+=dot(x(cost),y-7-k*11,n===1?rust:leaf);
    }
  }
  return plot(155,'Top shop, four orders at $10 and one at $30. Mean $14, longer right side. Reflected shop, one order at $10 and four at $30. Mean $26, longer left side.',
    body+label(x(10),150,'$10')+label(x(30),150,'$30')+label(x(20),150,'$20'));
}
function branches() {
  const x = a => 60+52*(a-1), y = s => 137-20*(s-4);
  const dash = 'stroke-dasharray="4 3"';
  let body = label(3,15,'Sales ($1,000s)','start')+line(36,26,36,149)+line(36,149,292,149);
  for(let s=4;s<=9;s++) body+=label(25,y(s)+4,s,'end')+line(32,y(s),36,y(s));
  for(let a=1;a<=5;a++) body+=label(x(a),166,a)+line(x(a),149,x(a),153);
  body+=line(x(3),26,x(3),149,leaf,1.5,dash)+line(36,y(6),292,y(6),leaf,1.5,dash);
  for(const [i,s] of [4,7,6,4,9].entries()) {
    const px=x(i+1), py=y(s);
    body+=dot(px,py,rust)+label(px+8,py-4,'ABCDE'[i],'start');
  }
  return plot(189,'Each dot represents one branch. Advertising and sales in thousands of dollars are A (1, 4), B (2, 7), C (3, 6), D (4, 4), E (5, 9). The dashed means meet at (3, 6).',body+label(162,185,'Advertising ($1,000s)'));
}
function fillLevels(tails) {
  // One common normal density. In the second diagram draw the *cutoffs*
  // for equal coverage under different tail allocations, on a shared axis.
  const x = z => +(160+37*z).toFixed(2);
  const y = z => +(117-92*Math.exp(-z*z/2)).toFixed(2);
  const curve = (a,b) => Array.from({length:121},(_,i)=>{
    const z=a+(b-a)*i/120;
    return (i?'L':'M')+x(z)+' '+y(z);
  }).join('');
  function area(a,b,fill) {
    return '<path fill="'+fill+'" d="'+curve(a,b)+'L'+x(b)+' 117L'+x(a)+' 117Z"/>';
  }
  if (tails) {
    const edge = 1.644854, z = 1.959964;
    const bottom = 111;
    const body = label(2,16,'Up to the 95th percentile','start')+
      line(12,42,308,42,rule,5)+line(12,42,x(edge),42,leaf,5)+
      line(11,42,20,35,leaf,2)+line(11,42,20,49,leaf,2)+
      dot(x(edge),42,rust)+label(x(edge),64,'506.58')+
      label(2,90,'Middle 95% of fills','start')+
      line(12,bottom,308,bottom,rule,5)+line(x(-z),bottom,x(z),bottom,leaf,5)+
      dot(x(-z),bottom,rust)+dot(x(z),bottom,rust)+
      label(x(-z),bottom+22,'492.16')+label(x(z),bottom+22,'507.84')+
      line(160,32,160,55,ink,1.2)+line(160,101,160,122,ink,1.2)+
      label(160,153,'Fill level (mL), centered on 500');
    return plot(158,'Both ranges cover 95% of the normal model. The top range extends down without a lower cutoff and ends at 506.58 mL. The central range runs from 492.16 to 507.84 mL.',body);
  }
  let body = area(-4,-1,'#f0d6bc')+area(-1,1,'#b0d5bc')+area(1,4,'#f0d6bc')+
    '<path fill="none" d="'+curve(-4,4)+'" stroke="'+ink+'" stroke-width="1.8"/>'+
    line(x(-4),117,x(4),117,ink);
  for(const z of [-1,0,1]){
    body+=line(x(z),y(z),x(z),117,ink,1,'stroke-dasharray="3 3"')+
      label(x(z),136,500+4*z);
  }
  body+=label(160,15,'Middle 68.27%')+label(45,73,'Below 496')+label(275,73,'Above 504')+
    line(58,80,x(-1.8),105,rust)+line(262,80,x(1.8),105,rust)+label(160,156,'Fill level (mL)');
  return plot(161,'Normal fill levels with mean 500 and standard deviation 4 mL. The central 68.27% lies between 496 and 504 mL. The two tails are equal.',body);
}
const plots = {deliveries, skewness, branches, fills:()=>fillLevels(false), cutoffs:()=>fillLevels(true)};

const figures = {
  'case-median': {
    title:'What changes if the largest order shrinks?',
    body:table(['Largest order','Total','Mean','Median'],[
      ['$200','$540','$45','$31'],['$50','$390','$32.50','$31']
    ]),
    read:'Only the last of the 12 purchases changes in this hypothetical comparison. Revenue falls by $150. The two middle values, $30 and $32, stay in place.'
  },
  'prob-step-5': {
    title:'The same 90 flagged issues in two different groups',
    body:alerts(),
    read:'In the 10,000-order model, the top bar asks how many issues trigger an alert. The bottom bar asks how many alerts reveal an issue. Both count the same 90 orders, but only the second answers the reviewer’s question.'
  },
  'rv-step-2': {
    first:true, title:'Ten slots that match the proposed model',
    body:table(['Orders per slot','Slots in ten','Chance','Total orders'],[
      ['0','1','10%','0'],['1','3','30%','3'],['2','4','40%','8'],['3','2','20%','6']
    ]),
    read:'Four slots with two orders contribute eight orders. These slots illustrate the model. A real batch of ten can differ.'
  },
  'rv-step-7': {
    title:'Standard normal table · area to the left',
    body:table(['Score','+0.00','+0.03','+0.06'],[
      ['1.0','0.8413','0.8485','0.8554'],
      ['1.2','0.8849','0.8907','0.8962'],
      ['1.9','0.9713','0.9732','0.9750']
    ]),
    read:'Add the row and column to get the score. For 1.00, row 1.0 and column +0.00 give 0.8413. That leaves 0.1587 above 1.00 and, by symmetry, the same share below −1.00.'
  },
  'sampling-center': {
    first:true, title:'What does a single dot stand for?',
    body:samples(),
    read:'Draw twice with replacement. The $10 and $30 credits average $20. The bottom row gives one dot to each of nine equally likely ordered pairs. Three average $20. This is the sampling distribution of the mean.'
  },
  'estimation-step-6': {
    first:true, title:'Two samples, one fixed mean',
    body:intervals(),
    read:'Each dot averages 25 orders. With a known SD of $12, each interval reaches about $4.70 either way. These two examples show a hit and a miss. The 95% describes coverage over many such samples.'
  },
  'hypothesis-step-2': {
    first:true, title:'What could happen in 1,000 studies of 64 jobs each?',
    body:table(['True mean','Flag a rise','No flag'],[
      ['50 min','50 false alarms','950 correct decisions'],
      ['52 min','639 detections','361 misses']
    ]),
    read:'Expected counts for a right-sided 5% test, rounded. Assume independent normal times with known SD 8 minutes. At 50 a flag is a false alarm. At 52 a failure to flag is a miss.'
  },
  'anova-step-3': {
    first:true, title:'Same process means, different spread',
    body:packing(),
    read:'Above each guide the outer times sit two minutes from the mean. Below it the gaps double. The means stay at 20, 24 and 27 minutes. Which comparison looks clearer?'
  },
  'regression-step-3': {
    first:true, title:'Read the vertical gap at the same spend',
    body:residuals(),
    read:'At $300 of advertising, 160 orders put the week about 13.93 orders above the line. At $400, 150 orders put it about 15.36 below. The signed vertical gap is the residual, actual minus fitted.'
  }
};
function figure(part) {
  const item = figures[part];
  if (!item) return '';
  return `<figure class="learning-figure" data-learning-figure="${part}"><figcaption>${item.title}</figcaption>${item.body}<p>${item.read}</p></figure>`;
}
module.exports = {figure, figures, table, plots};
