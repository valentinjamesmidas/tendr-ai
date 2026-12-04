export type Card = {subject:string;origin:string;document:string;locator:string;revision:string;publicFact:string;ownerRole:string};
export const version:1;
export const fields:Array<keyof Card>;
export const roles:string[];
export const owners:string[];
export function blank():Card;
export function parseCard(source:unknown):Card;
export function serializeCard(card:object):string;
