/* request status: [customer wording, badge tone, team wording] */
export const STATUS: Record<string, [string, string, string]> = {
  matching: ['Finding your washer', 'warn', 'Needs washer'],
  quote: ['Preparing your quote', 'warn', 'Needs quote'],
  payfail: ['Payment failed', 'bad', 'Payment failed'],
  quoted: ['Quote ready', 'info', 'Quote sent'],
  matched: ['Washer confirmed', 'info', 'Matched'],
  enroute: ['On the way', 'info', 'On the way'],
  arrived: ['Washer arrived', 'info', 'Arrived'],
  washing: ['Washing now', 'info', 'Washing'],
  done: ['Wash complete', 'ok', 'Done, charge card'],
  paid: ['Paid', 'ok', 'Paid'],
  cancelled: ['Cancelled', '', 'Cancelled'],
  out: ['Confirming your price', 'warn', 'Out of area: confirm'],
}

/* the happy path of a wash, from request to payment */
export const FLOW = ['matching', 'matched', 'enroute', 'arrived', 'washing', 'done', 'paid']
