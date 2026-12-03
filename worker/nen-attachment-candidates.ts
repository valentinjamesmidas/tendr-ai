import { nenAttachmentCandidateLimit, type NenAttachmentCandidate, type SourceDocument } from '../packages/schemas/src/index';

const scanLimit = 140_000;
const maxQuote = 330;
// Require submission context, an action or explicit contents, and an identifiable document kind in the same passage.
const submission = /(?<!\p{L})(?:v nabídce|do nabídky|součástí nabídky|s nabídkou|při podání nabídky|k nabídce|nabídka (?:musí obsahovat|obsahuje))(?!\p{L})/iu;
const attachment = /(?<!\p{L})(?:příloh|formulář|krycí list|čestné prohlášení|doklad|kopi[ei]|výpis|certifikát|(?:návrh|vzor) smlouvy|položkov[ýé] rozpočet)/iu;
const instruction = /(?<!\p{L})(?:obsahuje|předlož|předklád|přilož|přiklád|dolož|doklád|musí|uvede|zařadí|součástí nabídky)/iu;
const exclude = /(?<!\p{L})(?:není|nemusí|nevyžaduje|nepředklád|nepřiklád|nedoklád|nepředlož|nepožaduje|nepřilož|nedolož|nikoli|nejsou|nepovinn|(?:až|teprve|pouze) po\s|po (?:výběru|uzavření|podpisu|rozhodnutí|výzvě)|před (?:uzavřením|podpisem) smlouvy|vybran[ýé][^\s.,;]*\s+(?:dodavatel|účastník|uchazeč)|na (?:písemnou )?výzvu|(?:může|lze)\s+(?:předlož|přilož|dolož))/iu;

export function findAttachmentCandidates(parts: readonly SourceDocument[]): NenAttachmentCandidate[] {
 const result:NenAttachmentCandidate[] = [];
 const seen = new Set<string>();
 let remaining = scanLimit;
 for (const part of parts) {
  if (part.content.length > remaining) break;
  remaining -= part.content.length;
  // Do not stitch segments or infer from filenames. Deliberately omit sentences too long to quote in full.
  for (const sentence of part.content.split(/(?<=[.!?])\s+(?=[\p{Lu}])|[\r\n]+/u)) {
   const quote = sentence.trim();
   if (quote.length < 20 || quote.length > maxQuote) continue;
   if (!submission.test(quote) || !attachment.test(quote) || !instruction.test(quote) || exclude.test(quote)) continue;
   const signature = `${part.version}\n${quote}`;
   if (seen.has(signature)) continue;
   seen.add(signature);
   result.push({documentId:part.id,version:part.version,locator:part.locator,quote});
   if (result.length >= nenAttachmentCandidateLimit) return result;
  }
 }
 return result;
}
