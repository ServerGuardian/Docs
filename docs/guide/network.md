# Contributing to the network

ServerGuardian works across servers. When your servers record bans and see players join, other server owners can use that to decide who to let in, and you can do the same with theirs. **Contribute to the network** is the setting that decides whether your servers take part in that. It is on by default. It helps protect other communities, and your own if you move up a plan.

## What contributing means

When a server contributes, three things it records can be used in other owners' join checks:

- **Bans** the server records.
- **Join history**: which players joined the server, and when.
- **IP address and hardware sightings**: that a player was seen from a network or a computer. These are kept as one-way hashes. The raw address or hardware id is never stored.

Another owner never sees any of this as a list. They only ever learn pass or block for a player joining their own server, as with [your own rules](/guide/rules).

Your bans count in the same way as anyone else's: another owner's rule acts on them under the usual conditions, never on a single ban alone.

## Where to change it

In the portal, open **Network**.

- **The account setting** turns contributing on or off for every server you own. Only an **owner** can change it.
- **Each server** can follow the account setting, or be set on or off on its own. Owners and admins can change a server.

You are asked to confirm before a change, and the confirmation says what will happen. Every change is recorded on the [Activity page](/operators/team), and every owner on the team gets a notice, so a change by one person is never a surprise to the others.

A new account is asked when the first server is added. You can change your answer there at any time.

## What turning it off does

| Your plan              | Contributing on                                    | Contributing off                                                                                                                 |
| ---------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Free**               | Your join checks use the bans on your own servers. | The same. Free never uses other owners' records, so turning it off changes nothing you receive.                                  |
| **Pro**                | Your join checks use the whole network.            | Your join checks stop using other owners' bans, linked accounts and standing. They still match players against your own servers. |
| **Max and Enterprise** | Your join checks use the whole network.            | Your join checks still use the whole network.                                                                                    |

A server that does not contribute is left out of other owners' checks: its bans, its join history and its IP and hardware sightings are not used for any other owner's decision. This takes effect straight away, and nothing is deleted. Turn it back on and everything your server recorded is used again. Your own servers keep using everything they recorded.

The [rules page](/guide/rules) marks the rules a server cannot use at the moment, and they start working again by themselves.

## What stays the same

A player's hashed platform account and their record stay in one place whether or not any server contributes. That is how your own ban list finds the same person again on your next server, and how a player's [rights requests](/players/) cover every server at once. They are not used for another owner's decision.

## Players who are new to the network

A player's standing depends partly on how long they have been seen. That age counts only from a server that contributes. A player seen only by servers that are not contributing looks new to everyone else until a contributing server sees them. If you turn contributing off on a server and use the **Standing needed to join** rule, the ages it can see come from your own servers' history and from the servers that do contribute.
