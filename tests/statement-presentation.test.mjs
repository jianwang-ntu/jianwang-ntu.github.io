import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const svgFile = new URL('../src/assets/reliable-autonomy-overview.svg', import.meta.url);

let vite;
let App;
let MemoryRouter;
let consoleError;

test.before(async () => {
  consoleError = console.error;
  console.error = (...args) => {
    if (String(args[0]).startsWith('Warning: useLayoutEffect does nothing on the server')) return;
    consoleError(...args);
  };
  vite = await createServer({
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false, port: 0, strictPort: false },
  });
  ({ default: App } = await vite.ssrLoadModule('/src/App.jsx'));
  ({ MemoryRouter } = await import('react-router-dom'));
});

test.after(async () => {
  await vite.close();
  console.error = consoleError;
});

function renderRoute(route) {
  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: [route] },
      React.createElement(App),
    ),
  );
}

test('all three section diagrams open their displayed full-size asset in a new tab', () => {
  const html = renderRoute('/statement_multi_agent');
  const links = [...html.matchAll(/<a\b[^>]*class="statement-diagram-link"[^>]*>(<img\b[^>]*>)<\/a>/g)];
  assert.equal(links.length, 3);
  for (const [link, image] of links) {
    const src = image.match(/src="([^"]+)"/)?.[1];
    assert.ok(src);
    assert.ok(link.includes(`href="${src}"`));
    assert.match(link, /target="_blank"/);
    assert.match(link, /rel="noreferrer"/);
    assert.match(image, /alt="[^"]+"/);
  }
});

test('the multi-agent page retains its supplied image with full-size access and statement links', () => {
  const html = renderRoute('/statement_multi_agent');
  const figure = html.match(/<figure\b[^>]*id="research-overview"[^>]*>[\s\S]*?<\/figure>/)?.[0] || '';
  const image = figure.match(/<img\b[^>]*>/)?.[0];
  assert.ok(image, 'Home must display the supplied illustration as an image');
  const src = image.match(/src="([^"]+)"/)?.[1];
  assert.equal(src, '/images/research/reliable-agents-human-control.svg?v=original-layout-20261007', 'Deployment rewrites the public image path to S3');
  const vectorFile = new URL('../public/images/research/reliable-agents-human-control.svg', import.meta.url);
  assert.ok(existsSync(vectorFile), 'The S3-backed vector source is missing');
  const vector = readFileSync(vectorFile, 'utf8');
  assert.match(vector, /viewBox="0 0 1448 1086"/);
  assert.equal((vector.match(/<image\b/g) || []).length, 4, 'Restore the human and three agent illustrations as separate original crops');
  assert.equal((vector.match(/class="original-role"/g) || []).length, 4);
  assert.match(vector, /<text\b/);
  assert.match(image, /width="1448" height="1086"/);
  assert.match(image, /alt="Reliable AI agents under human control:[^"]+"/);
  assert.ok(figure.includes(`href="${src}"`), 'The full-size link must open the displayed asset');
  assert.match(figure, /Open full-size image/);
  assert.doesNotMatch(figure, /<object\b|full-size SVG/);

  for (const target of [
    'i-scalable-oversight-under-adaptation',
    'ii-safety-preserving-learning-and-feedback',
    'iii-control-across-time-and-delegation',
  ]) assert.ok(html.includes(`href="/statement_multi_agent#${target}"`), target);
  assert.doesNotMatch(figure, /Industry grounding|Percentages|company endorsement/);
});

test('the homepage keeps its introduction concise and displays the current research overview', () => {
  const home = renderRoute('/home');
  const research = home.match(/<section\b[^>]*aria-labelledby="interests-title"[^>]*>[\s\S]*?<\/section>/)?.[0] || '';
  const paragraphs = [...research.split('<figure')[0].matchAll(/<p>([\s\S]*?)<\/p>/g)];
  assert.equal(paragraphs.length, 1, 'Use the approved one-sentence homepage summary');
  const prose = paragraphs.map(match => match[1].replace(/<[^>]+>/g, '')).join(' ');
  assert.ok(prose.trim().split(/\s+/).length <= 50, 'Keep the homepage summary brief');
  assert.doesNotMatch(research, /reliable-agents-human-control\.svg|Trustworthy Code LLMs|limited gains/);
  assert.match(research, /aria-label="Reusable reasoning and reliable coding agents"/);
  assert.match(research, /href="\/agent_reliable\.html"/);
  const primary = renderRoute('/statement');
  const foundation = primary.match(/<details\b[^>]*id="research-foundation-and-approach"[^>]*>[\s\S]*?<\/details>/)?.[0] || '';
  assert.ok(foundation);
  assert.doesNotMatch(foundation.split('>')[0], /\bopen(?:=|\s|$)/);
  assert.match(foundation, /href="\/pubs\/loop-r1"/);
});

test('Home links the deepfake recognition to the supplied news report', () => {
  const html = renderRoute('/home');
  const recognition = html.match(/<section\b[^>]*aria-labelledby="award-title"[^>]*>[\s\S]*?<\/section>/)?.[0] || '';

  assert.match(
    recognition,
    /<a href="https:\/\/www\.straitstimes\.com\/tech\/tech-news\/singaporean-wins-100k-prize-in-challenge-to-build-ai-models-that-detect-deepfakes" target="_blank" rel="noreferrer"><strong>AI Singapore Deepfake Detection Challenge, 2022<\/strong><\/a>/,
  );
  assert.match(recognition, /3rd place · S\$100,000 prize/);
});

test('Home presents the four reviewer services as compact prose', () => {
  const html = renderRoute('/home');
  const service = html.match(/<section\b[^>]*aria-labelledby="service-title"[^>]*>[\s\S]*?<\/section>/)?.[0] || '';

  assert.match(service, /<h2 id="service-title">Academic service<\/h2>/);
  assert.match(service, /Reviewer/);
  for (const label of [
    'NeurIPS 2026',
    'ACM TOSEM (2026)',
    'ICSE 2026 Shadow PC',
    'ASE 2026 Artifact Evaluation',
  ]) assert.ok(service.includes(label), label);
  assert.doesNotMatch(service, /<table\b|class="[^"]*(?:card|grid)/);
});

test('the overview is a vector SVG whose nine research blocks are links', () => {
  assert.ok(existsSync(svgFile), 'vector overview SVG is missing');
  const svg = readFileSync(svgFile, 'utf8');
  const linkedBlocks = [...svg.matchAll(/<a\b[^>]*href="\/statement#([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  const expectedTargets = [
    'i-scalable-oversight-under-adaptation',
    'ii-safety-preserving-learning-and-feedback',
    'iii-control-across-time-and-delegation',
  ];

  assert.match(svg, /^<svg\b/);
  assert.doesNotMatch(svg, /<image\b/i);
  assert.equal(linkedBlocks.length, 9);
  for (const [, , block] of linkedBlocks) assert.match(block, /<rect\b/);
  for (const target of expectedTargets) {
    assert.equal(linkedBlocks.filter(([, href]) => href === target).length, 3, target);
  }

  const html = renderRoute('/statement_multi_agent');
  assert.match(html, /<img\b[^>]*src="\/images\/research\/reliable-agents-human-control\.svg\?v=original-layout-20261007"/);
  assert.doesNotMatch(html, /<object\b/);
});

test('the top connectors stay below the research-area headings', () => {
  const svg = readFileSync(svgFile, 'utf8');
  const connectorPaths = [...svg.matchAll(/<path class="connector" d="([^"]+)"/g)];

  assert.ok(connectorPaths.length >= 2, 'expected the two top connector paths');
  for (const [, path] of connectorPaths.slice(0, 2)) {
    const coordinates = path.match(/-?\d+(?:\.\d+)?/g)?.map(Number) || [];
    const yCoordinates = coordinates.filter((_, index) => index % 2 === 1);
    assert.ok(
      Math.min(...yCoordinates) >= 340,
      `top connector enters the heading band: ${path}`,
    );
  }
});

test('the long learning heading breaks before the adjacent icon', () => {
  const svg = readFileSync(svgFile, 'utf8');
  assert.match(
    svg,
    /<text class="area area-long" x="910" y="238"><tspan x="910">II\. Safety-Preserving<\/tspan><tspan x="910" dy="36">Learning<\/tspan><\/text>/,
  );
});

test('the overview reports company-level JD signals with their evidence boundary', () => {
  const svg = readFileSync(svgFile, 'utf8');
  const expected = {
    'industry-oversight': [
      ['OpenAI', '11.2%'], ['Anthropic', '7.0%'], ['DeepSeek', '0.0%'],
      ['MiniMax', '1.3%'], ['Moonshot', '1.9%'], ['Zhipu', '0.0%'],
    ],
    'industry-learning': [
      ['OpenAI', '3.7%'], ['Anthropic', '1.2%'], ['DeepSeek', '0.0%'],
      ['MiniMax', '0.0%'], ['Moonshot', '1.9%'], ['Zhipu', '0.0%'],
    ],
    'industry-control': [
      ['OpenAI', '5.3%'], ['Anthropic', '3.0%'], ['DeepSeek', '8.7%'],
      ['MiniMax', '2.7%'], ['Moonshot', '3.8%'], ['Zhipu', '3.1%'],
    ],
  };

  assert.match(svg, />Industry Signals in the Collected JD Sample</);
  assert.match(svg, />829 deduplicated JDs</);
  assert.match(svg, />Theme matches ÷ each company’s collected JDs</);
  assert.match(svg, />Sample proxy, not company endorsement or investment</);

  for (const [id, rows] of Object.entries(expected)) {
    const start = svg.indexOf(`id="${id}"`);
    const end = svg.indexOf('</g>', start);
    assert.ok(start >= 0 && end > start, id);
    const card = svg.slice(start, end);
    for (const [company, percentage] of rows) {
      assert.match(card, new RegExp(`>${company}<[\\s\\S]{0,220}>${percentage.replace('.', '\\.') }<`));
    }
  }

  const html = renderRoute('/statement_multi_agent');
  assert.match(html, /reliable-agents-human-control\.svg/);
});

test('Statement offers JD sources collapsed by default without adding them to Home', () => {
  const html = renderRoute('/statement_multi_agent');
  const disclosure = html.match(/<details\b[^>]*id="industry-jd-references"[^>]*>[\s\S]*?<\/details>/)?.[0];
  assert.ok(disclosure, 'The percentage figure needs its JD source disclosure');
  assert.match(disclosure, /<summary>References \(JD sources\)<\/summary>/);
  assert.doesNotMatch(disclosure, /^<details[^>]*\sopen(?:[\s=>])/);
  assert.ok(html.indexOf(disclosure) > html.indexOf('</figure>'), 'Sources should follow the figure');
  assert.doesNotMatch(renderRoute('/home'), /industry-jd-references|References \(JD sources\)/);
});

test('the JD reference list preserves all matched records grouped by research direction and company', () => {
  const html = renderRoute('/statement_multi_agent');
  const disclosure = html.match(/<details\b[^>]*id="industry-jd-references"[^>]*>[\s\S]*?<\/details>/)?.[0] || '';
  const ids = [...disclosure.matchAll(/<code>([^<]+)<\/code>/g)].map(match => match[1]);
  assert.equal(ids.length, 89, 'All theme assignments must be inspectable');
  assert.equal(new Set(ids).size, 77, 'Cross-theme matches must not be removed');
  assert.equal((disclosure.match(/<h3\b/g) || []).length, 3);
  const companies = [...disclosure.matchAll(/<p><strong>([^<]+) — (\d+) matched records?<\/strong><\/p>\s*<ul>([\s\S]*?)<\/ul>/g)];
  assert.deepEqual(companies.map(([, name, count]) => [name, Number(count)]), [
    ['OpenAI', 21], ['Anthropic', 23], ['MiniMax', 1], ['Moonshot', 1],
    ['OpenAI', 7], ['Anthropic', 4], ['Moonshot', 1],
    ['OpenAI', 10], ['Anthropic', 10], ['DeepSeek', 2], ['MiniMax', 2], ['Moonshot', 2], ['Zhipu', 5],
  ]);
  for (const [, name, count, list] of companies) {
    assert.equal((list.match(/<li>/g) || []).length, Number(count), name);
  }
  assert.match(disclosure, /12–13 September 2026/);
  assert.match(disclosure, /not a list of currently open positions/);
  assert.match(disclosure, /one assessor/);
  assert.match(disclosure, /broad themes, including enabling technical foundations/);
  assert.match(disclosure, /does not establish direct research on or endorsement of every subproblem/);
  assert.match(disclosure, /Generic capability evaluation alone is excluded/);
  assert.match(disclosure, /Generic SFT\/RL\/post-training alone is excluded/);
  assert.match(disclosure, /without an agent-execution context is excluded/);
  assert.doesNotMatch(disclosure, /<table|<a\b/);
  assert.doesNotMatch(disclosure, /&lt;!--|Research_Overview_JD_Method\.md/);
});

test('the public statement omits appendices while retaining the core agenda and references', () => {
  const html = renderRoute('/statement_multi_agent');
  const linkedPages = `${renderRoute('/home')}\n${renderRoute('/pubs/defects4c')}`;
  const article = html.match(/<article\b[\s\S]*<\/article>/)?.[0] || '';

  assert.match(article, /I\. Oversight before action/);
  assert.match(article, /II\. Preserving safety through continual updates/);
  assert.match(article, /III\. Authorization across delegated workflows/);
  assert.match(article, /References/);
  assert.doesNotMatch(article, /Appendix A|Appendix B|The eight JD JSONL files|\[J\d|appendic/i);
  assert.doesNotMatch(html, /href="[^"]*#appendix-/);
  assert.doesNotMatch(linkedPages, /href="[^"]*#(?:appendix-|how-my-existing-methods-carry-forward)/);
  assert.equal((article.match(/<h2\b/g) || []).length, 3);
});

test('statement bibliography is collapsed by default with its bookmark preserved', () => {
  const html = renderRoute('/statement_multi_agent');
  const disclosure = html.match(/<details\b[^>]*id="references"[^>]*>[\s\S]*?<\/details>/)?.[0];
  assert.ok(disclosure);
  assert.doesNotMatch(disclosure.split('>')[0], /\bopen(?:=|\s|$)/);
  assert.match(disclosure, /<summary>References<\/summary>/);
  assert.match(disclosure, /Do Code Semantics Help/);
});

test('Primary statement navigation and homepage directions consistently target the current statement', () => {
  const home = renderRoute('/home');
  const statement = readFileSync(new URL('../public/agent_reliable.html', import.meta.url), 'utf8');
  for (const route of ['/home', '/pubs', '/work', '/cv', '/blog', '/statement', '/statement_multi_agent', '/research_coding_statement']) {
    const html = renderRoute(route);
    const nav = html.match(/<nav\b[^>]*aria-label="Main navigation"[^>]*>[\s\S]*?<\/nav>/)?.[0] || '';
    const link = [...nav.matchAll(/<a\b[^>]*>/g)].map(match => match[0]).find(anchor => anchor.includes('aria-label="Research statement"')) || '';
    assert.match(link, /href="\/agent_reliable\.html"/, route);
  }
  const standaloneNav = statement.match(/<nav\b[^>]*aria-label="Main navigation"[^>]*>[\s\S]*?<\/nav>/)?.[0] || '';
  assert.match(standaloneNav, /href="\/agent_reliable\.html"[^>]*>Research statement<\/a>/);
  assert.doesNotMatch(standaloneNav, /href="\/statement"/);
  assert.match(renderRoute('/cv'), /href="\/agent_reliable\.html">research statement<\/a>/);
  assert.match(renderRoute('/research_coding_statement'), /href="\/agent_reliable\.html">Primary research statement/);
  for (const target of ['reusable-reasoning', 'reliable-coding-agents']) {
    assert.ok(home.includes(`href="/agent_reliable.html#${target}"`), target);
    assert.ok(statement.includes(`id="${target}"`), target);
  }
  assert.match(home, /combining large language models with symbolic reasoning/);
  assert.match(home, /<em>neurosymbolic programming<\/em>/);
  assert.match(home, /mathematical reasoning, clinical decision-making, and software engineering/);
  assert.match(statement, /My long-term goal is/);
  assert.doesNotMatch(home, /learn formal reasoning|preserving guarantees through change/);
});

test('research foundation is collapsed while the introduction stays visible', () => {
  const html = renderRoute('/statement_multi_agent');
  const disclosure = html.match(/<details\b[^>]*id="research-foundation-and-approach"[^>]*>[\s\S]*?<\/details>/)?.[0];
  assert.ok(disclosure);
  assert.doesNotMatch(disclosure.split('>')[0], /\bopen(?:=|\s|$)/);
  assert.match(disclosure, /<summary>Research foundation and approach<\/summary>/);
  assert.match(disclosure, /the evaluated settings show limited gains/);
  assert.doesNotMatch(disclosure, /I study AI agents|Assurance/);
  assert.ok(html.indexOf('I study AI agents') < html.indexOf(disclosure));
});

test('the multi-agent overview offers responsive keyboard links to all three statement sections', () => {
  for (const route of ['/statement_multi_agent']) {
    const html = renderRoute(route);
    const links = [...html.matchAll(/<a\b[^>]*class="research-image-link"[^>]*>/g)].map(match => match[0]);
    assert.equal(links.length, 13);
    for (const link of links) {
      assert.match(link, /aria-label="[^"]+"/);
      assert.match(link, /left:[\d.]+%;top:[\d.]+%;width:[\d.]+%;height:[\d.]+%/);
    }
    for (const target of ['i-scalable-oversight-under-adaptation', 'ii-safety-preserving-learning-and-feedback', 'iii-control-across-time-and-delegation']) {
      assert.ok(links.some(link => link.includes(`/statement_multi_agent#${target}`)), target);
    }
  }
});
