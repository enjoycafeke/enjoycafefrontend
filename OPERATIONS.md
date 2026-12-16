# Enjoy Café • Staff operations

## Updating from version 12 or 13

Stop the server and back up the entire private folder first. Extract the archive into F:\ and replace application files. Keep your existing private folder in place. Run START.cmd and open http://127.0.0.1:8085/admin. Reload with Ctrl + F5.

Sign in with the original private/admin-key.txt key. Enter your name on first use. The administrator key identifies this person going forward. If staff have used this key before, replace its contents with a new random key while the server is stopped. Restart to end existing sessions.

Use Staff to issue a unique key per employee. Copy the key when it appears and deliver it privately. Staff use the same sign-in screen. Disable a key when someone leaves or loses access. Only the administrator manages staff. All active keys can see contacts and payments and update all branches. Sign out at shift changes. The signed-in name is recorded automatically. Recipient, rider, assignment and received-by entries are staff statements.

## Working an order

- Open Orders and select a branch and date range. Choose Active for open work. Filter by progress, service or method. Search by reference, order number, phone, customer, rider or employee. Open a row to see its meals and history.
- For delivery, send a fee quote and wait for customer acceptance. Customers accept in My orders. The team arranges delivery separately.
- In Kitchen select Start preparation. Confirm who is cooking and optionally enter minutes until ready. Server time records the actual start. The kitchen sorts preparation by rush status then earliest start. Changing the estimate or assignment preserves that time. An updated estimate runs from now. Blank clears it. Targets are flagged when overdue.
- Mark ready when cooking finishes. For delivery enter the rider on dispatch. Record the actual recipient at delivery or pickup, or the table for dine-in. Handoff can precede payment. Close only after payment and handoff. Preparation, readiness, receipt and closing are separate timestamps.
- Use Assignment, priority & cancellation to reassign work, change the target, flag a rush or cancel before handoff. Priority changes and cancellations need reasons. Check the timeline for the signed-in operator and time in Nairobi. Historical gaps remain unrecorded.
- The dashboard refreshes every 15 seconds while visible outside forms and details. Close an open detail and refresh if another user has changed it. Old changes are rejected.

## Cashier

Unpaid includes pending verification. A customer reference alone never confirms funds. Check your own merchant records before recording payment. Enter the full amount, actual method, transaction reference and receiver. The operator confirming it is captured separately. Cash can use an automatic receipt number. Other methods require a unique code. M-PESA discrepancies require an explanation. One full payment per order is supported.

Cancellation after payment flags Refund due. Return the funds separately and enter a unique refund reference. This system records transactions and does not transfer money. A cancelled unpaid order is voided. Past closed orders remain unchanged.

Overview shows gross confirmed receipts including delivery fees by payment date. Net receipts subtract full refunds on their refund dates. The daily chart shows gross receipts. Order and kitchen filters use placement date. Payments lists one row per order using its latest refund, payment or placement date. Its matching subtotal describes the filtered orders, which can differ from period cash flow. Use All dates to find outstanding orders from earlier days.

## Guest discovery in version 14

Use the public menu address followed by /karen/?visit=1 or /haile/?visit=1 for table QR links. These links signal an optional visit and do not verify physical presence. The page waits one minute before inviting feedback when idle. Regular browsing allows one rotating suggestion per tab session. A guest can mute suggestions under Play. The existing photo teaser runs separately and respects mute.

Order invitations use the last three orders saved in the same branch and browser. The page checks while idle for up to about 30 minutes. It offers feedback once per recent handoff within 24 hours, with at least two minutes between bubbles. My orders also offers feedback after handoff. Closing the website stops checks. Star ratings require the existing Google sign-in setup. Written feedback works without it. Order labels in comments are for context and do not authenticate reviews.

Points are local game scores only. Clearing browser data resets them. No discounts or redemption are enabled.
