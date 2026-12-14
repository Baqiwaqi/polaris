# Polaris

Polaris describes a software design and the decisions behind it. The same design can be explored on a map, read as a list, or reviewed through questions.

## Language

**Project**

The complete design of one application, including its **Features**, **Links**, and **Design questions**.

**Feature**

A capability a user can recognize, such as creating a quote. A **Feature** belongs to one **Module** and can have several **Source references**.

_Avoid_ calling a feature a card or node outside the map.

**Module**

A named group of related **Features**, such as Sales or Billing.

**Source reference**

A path from the root of a codebase to a file that implements a **Feature**, optionally identifying a symbol in that file.

**Link**

A directed relationship between two distinct **Features**. Each pair can have only one link, even if its direction is reversed.

**Direct link**

A **Link** where both steps must finish together.

**Loose link**

A **Link** where the next step can happen independently, such as invoicing after delivery.

**Design question**

An issue to resolve about one **Feature**. It may also concern another feature or a **Link** between them.

**Suggested question**

A **Design question** inferred from the current design. It can disappear as the design changes until someone records a **Decision**.

**Decision**

The recorded answer to a **Design question**. A decision can also establish a **Link** or change its kind.
