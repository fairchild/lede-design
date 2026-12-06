import type { InboxMessage } from '@/components/lede/flows/inbox';
import type { AppearancePrefs } from '@/components/lede/flows/settings';

// [id, from, subject, first line, display date, datetime, unread]
type Row = [string, string, string, string, string, string, boolean?];
const rows: Row[] = [
  ['m1', 'Priya Raman', 'Customer panel: three topics so far', 'Thanks for the topics. Here is the short list for the panel on March 19…', '9:41 AM', '2026-12-04T09:41', true],
  ['m2', 'Acme Supplies', 'Invoice 2291 for November', 'Your invoice for November is attached. Payment is due on December 20.', '9:02 AM', '2026-12-04T09:02', true],
  ['m3', 'The Weekly Brief', 'Five things to read this weekend', 'This week: the quiet comeback of the paper notebook, and more.', '7:00 AM', '2026-12-04T07:00', true],
  ['m4', 'Ari Chen', 'Roadmap session: draft agenda', 'Here is a first pass at Thursday morning. Two hours, three parts…', 'Thu', '2026-12-03T16:12'],
  ['m5', 'Acme Supplies', 'Your order has shipped', 'Order 7731, two boxes of A4 paper and toner, arrives Monday.', 'Thu', '2026-12-03T11:30'],
  ['m6', 'Design Digest', 'Issue 112: type on small screens', 'How three newsrooms set their body text for phones, with numbers.', 'Thu', '2026-12-03T06:00', true],
  ['m7', 'Dana Okafor', 'Released the Riverside dates', 'Done: I told the Riverside center we are releasing March 18 and 19.', 'Wed', '2026-12-02T15:48'],
  ['m8', 'Billing', 'Your receipt for December', 'Thanks for your payment of $24.00 for the Team plan.', 'Wed', '2026-12-02T08:15'],
  ['m9', 'Acme Supplies', 'Price changes from January', 'From January 1, prices on paper and toner change. The new list is below.', 'Tue', '2026-12-01T10:05'],
  ['m10', 'Tomás Herrera', 'Lunch for the offsite', 'Finance confirmed lunch for 34 on both days, on the team budget.', 'Tue', '2026-12-01T09:20'],
  ['m11', 'The Weekly Brief', 'The long read: who keeps the lights on', 'A night with the people who run the grid when everyone else is asleep.', 'Mon', '2026-11-30T07:00'],
  ['m12', 'Joanna Pike', 'Can we move our 1:1?', 'Something came up on Thursday afternoon. Would Friday at 10 work?', 'Mon', '2026-11-30T08:44', true],
  ['m13', 'Design Digest', 'Issue 111: the case for fewer colors', 'One accent, one neutral ramp, and why most palettes are too big.', 'Nov 27', '2026-11-27T06:00'],
  ['m14', 'Studio', 'New comment on “Offsite poster”', 'Ari: the dates on the poster still say Riverside.', 'Nov 26', '2026-11-26T14:02'],
  ['m15', 'Acme Supplies', 'Invoice 2240 is overdue', 'Our records show invoice 2240 for October is 5 days overdue.', 'Nov 25', '2026-11-25T09:00'],
  ['m16', 'Priya Raman', 'Re: panel guests', 'Two customers said yes. I am waiting on the third.', 'Nov 24', '2026-11-24T17:31'],
  ['m17', 'The Weekly Brief', 'Five things to read this weekend', 'This week: how libraries became the last free indoor space.', 'Nov 20', '2026-11-20T07:00'],
  ['m18', 'Ari Chen', 'Engineering dates for March', '18 and 19 work for engineering. I can run the roadmap session.', 'Nov 19', '2026-11-19T10:47'],
];

export const initialMessages: InboxMessage[] = rows.map(([id, from, subject, preview, date, datetime, unread]) => ({
  id, from, subject, preview, date, datetime, unread, body: [preview],
}));

export const initialAppearance: AppearancePrefs = { scheme: 'auto', highContrast: false, accent: 'blue', shape: 'soft', compact: false, solidGlass: false };
