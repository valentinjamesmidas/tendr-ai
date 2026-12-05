import { nenProfileDetailsSchema,type NenAnalysis } from '@tendr/schemas';
import { offerDate } from './customer-offer-request';

const clock = {
 minutes:new Intl.DateTimeFormat('cs-CZ',{dateStyle:'short',timeStyle:'short',timeZone:'UTC'}),
 seconds:new Intl.DateTimeFormat('cs-CZ',{dateStyle:'short',timeStyle:'medium',timeZone:'UTC'}),
};
const formatControls=/[\u200e\u200f\u202a-\u202e\u2066-\u2069\u061c]/u;

export function wordProfileSnapshot(report:Pick<NenAnalysis,'profile'|'checkedAt'>){
 const storedStatus=report.profile?.procedureStatus;
 const cleaned=storedStatus?.trim().replace(/\s+/gu,' ');
 // This is a label from a stored report, never a classification of the tender.
 const status=cleaned&&cleaned.length<=100&&!formatControls.test(cleaned)&&
  !Array.from(cleaned).some(c=>{const code=c.charCodeAt(0);return code<32||(code>=127&&code<=159);})?cleaned:null;
 const stamp=nenProfileDetailsSchema.shape.deadline.safeParse(report.profile?.deadline);
 // Source deadline has no offset. Use UTC for formatting only, to preserve its wall-clock
 // components on devices in any timezone. Do not compare it with "now" or add a timezone.
 const deadline=stamp.success&&stamp.data?{
  dateTime:stamp.data,
  label:(stamp.data.length===19&&!stamp.data.endsWith(':00')?clock.seconds:clock.minutes)
   .format(new Date(`${stamp.data}Z`)),
 }:null;
 return {status,deadline,snapshotLabel:offerDate.format(new Date(report.checkedAt))};
}
