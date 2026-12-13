# CRM platform

## Functional design

### Contacts · Relationships

Record the people who work for each customer, their roles and how to reach them.

### Products · Sales

Manage the product catalog and set prices for new quotes.

- Products → Quotes · unit price (direct) — Use the current price when adding a product to a quote.

### Payments · Finance

Record full and partial payments and calculate the outstanding balance.

### Customers · Relationships

Manage customer profiles and review each customer’s contacts and activities.

- Customers → Quotes · customer data (direct) — Copy the customer details when creating the quote.
- Customers → Contacts · contacts (direct) — Show the contacts associated with this customer.
- Customers → Tasks · follow-up (loose) — Schedule a follow-up task for a new customer.

### Quotes · Sales

Create and send quotes. Track which quotes each customer has accepted or declined.

- Quotes → Invoices · on approval (direct) — Create a draft invoice when the customer accepts the quote.
- Quotes → Email · delivery (loose) — Attach the quote to a message. The email can go out later.

### Invoices · Finance

Create invoices from accepted quotes and track due dates and outstanding balances.

- Invoices → Payments · payment (direct) — Apply a payment to an existing invoice.
- Invoices → Reminders · overdue (loose) — Check the outstanding balance after the due date.

### Tasks · Planning

Schedule a follow-up with a customer and assign it to a team member.

### Email · Communication

Send messages with attachments and track delivery.

### Reminders · Finance

Send a reminder when an overdue invoice still has an outstanding balance.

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
- **Contacts** · Should Contacts and Email share the “email address” field?
  - Context · Both features use this field without a link between them. Which feature owns changes to it?

## Design decisions

None.

## Technical design (draft)

A direct link requires both steps to finish together. A loose link lets the next step run independently.

### Contacts → Address book

- Data · contact, email address
- Interface · GET /customers/{id}/contacts

### Products → Catalog

- Data · product, price, tax rate
- Interface · GET /products/{id}
- Direct → Quote service · unit price (define the response and what happens during an outage)

### Payments → Payment ledger

- Data · payment, invoice number, balance
- Interface · POST /payments

### Customers → Customer registry

- Data · customer, billing address, customer ID
- Interface · GET /customers/{id}
- Direct → Quote service · customer data (define the response and what happens during an outage)
- Direct → Address book · contacts (define the response and what happens during an outage)
- Loose → Task manager · follow-up (define the message and how to handle failures)

### Quotes → Quote service

- Data · customer, product, quote, total
- Interface · POST /quotes/{id}/accept
- Direct → Billing · on approval (define the response and what happens during an outage)
- Loose → Mail service · delivery (define the message and how to handle failures)

### Invoices → Billing

- Data · quote, invoice number, due date
- Interface · POST /invoices
- Direct → Payment ledger · payment (define the response and what happens during an outage)
- Loose → Scheduler · overdue (define the message and how to handle failures)

### Tasks → Task manager

- Data · task, assignee, deadline
- Interface · POST /tasks

### Email → Mail service

- Data · email address, message, attachment
- Interface · MessageQueued

### Reminders → Scheduler

- Data · due date, message, reminder date
- Interface · InvoiceOverdue
- Loose → Mail service · delivery (define the message and how to handle failures)
