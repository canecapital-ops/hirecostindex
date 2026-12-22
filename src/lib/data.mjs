import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd(), 'data');
const readDir = (d) => fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(root, d, f), 'utf8')));

export const countries = readDir('countries').sort((a, b) => a.name.localeCompare(b.name));
const stateOrder = ['texas', 'california', 'florida', 'new-york', 'delaware', 'georgia', 'illinois', 'north-carolina'];
export const states = readDir('states').sort((a, b) => stateOrder.indexOf(a.slug) - stateOrder.indexOf(b.slug));
export const usFederal = JSON.parse(fs.readFileSync(path.join(root, 'us-federal.json'), 'utf8'));

export const countryPath = (c) => '/' + c.slug + '-employer-cost-calculator/';
export const statePath = (s) => '/' + s.slug + '-payroll-tax-calculator/';
export const COMPARE_PATH = '/compare/deel-vs-remote-vs-oyster-vs-gusto/';
