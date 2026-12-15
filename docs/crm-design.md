# CRM platform

## Features

### Contacts · Relationships

Record the people who work for each customer, their roles and how to reach them.

- Tags · contact, email address

### Products · Sales

Manage the product catalog and set prices for new quotes.

- Tags · product, price, tax rate
- Products → Quotes · unit price (direct) — Use the current price when adding a product to a quote.

### Payments · Finance

Record full and partial payments and calculate the outstanding balance.

- Tags · payment, invoice number, balance

### Customers · Relationships

Manage customer profiles and review each customer’s contacts and activities.

- Tags · customer, billing address, customer ID
- Customers → Quotes · customer data (direct) — Copy the customer details when creating the quote.
- Customers → Contacts · contacts (direct) — Show the contacts associated with this customer.
- Customers → Tasks · follow-up (loose) — Schedule a follow-up task for a new customer.

### Quotes · Sales

Create and send quotes. Track which quotes each customer has accepted or declined.

- Tags · customer, product, quote, total
- Quotes → Invoices · on approval (direct) — Create a draft invoice when the customer accepts the quote.
- Quotes → Email · delivery (loose) — Attach the quote to a message. The email can go out later.

### Invoices · Finance

Create invoices from accepted quotes and track due dates and outstanding balances.

- Tags · quote, invoice number, due date
- Invoices → Payments · payment (direct) — Apply a payment to an existing invoice.
- Invoices → Reminders · overdue (loose) — Check the outstanding balance after the due date.

### Tasks · Planning

Schedule a follow-up with a customer and assign it to a team member.

- Tags · task, assignee, deadline

### Email · Communication

Send messages with attachments and track delivery.

- Tags · email address, message, attachment

### Reminders · Finance

Send a reminder when an overdue invoice still has an outstanding balance.

- Tags · due date, message, reminder date
- Reminders → Email · delivery (loose) — Send the reminder to the billing contact.

## Open design questions

- **Quotes** · Should accepting a quote immediately create an invoice?
  - Context · Some orders are billed on delivery. Can a customer accept a quote if billing is temporarily unavailable?
- **Quotes** · What happens to a sent quote when the product price changes?
  - Context · Decide whether each line keeps its original price and when a revised quote is needed.
- **Customers** · Should an address change appear on existing quotes?
  - Context · Customers and Quotes share customer data. Which details should a quote keep when it is issued?
- **Invoices** · Can a partial payment mark an invoice as paid?
  - Context · Decide when to recalculate the outstanding balance.
- **Contacts** · Should Contacts and Email be linked through “email address”?
  - Context · These features share a tag. Does one depend on the other?

## Design decisions

None.
