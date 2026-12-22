# Your team

Anyone who helps run your servers can have their own sign-in, with only what they need: a moderator to handle appeals and reports, an admin to run the servers, a viewer to look. You manage the team under **Team** in the portal.

## The roles

|                                                                | Owner |            Admin            | Moderator | Viewer |
| -------------------------------------------------------------- | :---: | :-------------------------: | :-------: | :----: |
| See servers, ban list, appeals, reports, dashboards, live view |   ✓   |              ✓              |     ✓     |   ✓    |
| **Answer appeals**                                             |   ✓   |              ✓              |     ✓     |        |
| **Handle reports** (dismiss, or act on)                        |   ✓   |              ✓              |     ✓     |        |
| **Add a ban by hand, lift an action**                          |   ✓   |              ✓              |     ✓     |        |
| Add and rename servers, change a server's rules                |   ✓   |              ✓              |           |        |
| API keys and webhooks                                          |   ✓   |              ✓              |           |        |
| Invite and manage the team                                     |   ✓   | moderators and viewers only |           |        |
| Remove a server                                                |   ✓   |                             |           |        |
| Plan and billing, accept the agreement                         |   ✓   |                             |           |        |

- A **moderator** or a **viewer** can be limited to **some of your servers**. They then see, and can act on, only those: the lists, the dashboards, the live view and the emails all follow it, and another server simply does not exist for them. Owners and admins always see every server.
- An **owner** can do everything, including inviting another owner. There is always at least one.
- The old read-only "member" is now a **viewer**.

## Inviting someone

1. Under **Team**, choose **Invite**, enter their email address, a role and, for a moderator or viewer, which servers.
2. They get an email with a link, good for 14 days. It lets them **choose a password**, and confirms their address. You can send it again after an hour.
3. They sign in and see only what their role allows. Until they follow the link they cannot sign in, but they do take up a place on your team. An invitation nobody follows for 14 days lapses, and frees the place.

### Someone who already has a ServerGuardian account

A person can belong to **several accounts** and switch between them (see [Working in more than one account](#working-in-more-than-one-account)). If you invite an address that already has a ServerGuardian login with a confirmed email address, they get no link: the invitation appears in their portal (under **Invitations**, in their notifications, and in a banner), and they **accept or decline** it. They keep their own account either way. It shows as **Invited** on your team until they answer, takes up a place meanwhile, and lapses after 14 days.

Either way you get the same answer from the invite form, so it cannot be used to find out who has an account. An address that is already on your team, or whose owner has not confirmed it yet, is told by email that someone tried, and nothing changes. A person you removed can be invited again.

## Working in more than one account

Everyone sees their account and role at the bottom of the sidebar. Someone who belongs to more than one account can open it to switch: it lists each account with their role in it and how many notifications wait there. Choosing another account reloads the portal in it: the pages, the roles and the notifications are those of that account alone. What someone does in one account never appears in another's activity.

- **Accept or decline** invitations under **Invitations**.
- **Leave** an account from **Your account**. You cannot leave your last account, or an account you are the only owner of. An owner of the account you left can invite you again.
- If you are **removed** from the account you are working in, you are moved to another of yours; if it was your only account, you are signed out everywhere.

## Changing and removing

- **Change** someone's role or servers at any time; it applies the next time they do anything.
- **Remove** someone and they lose their place in your account straight away. If they belong to other accounts, those are untouched and they carry on in one of them; if yours was their only one, they are signed out everywhere.
- Nobody can change or remove **themselves**, and an admin cannot touch an owner or another admin.

## Appeals and emails

When a player appeals, the email goes to your owners, your admins and the moderators who may work on that server. Any of them who may answer can; the first answer is the one that counts.

## Seeing what the team did

Owners and admins can open **Activity** to see who did what: invitations and changes to the team, servers added or changed, join rules edited, API keys made or revoked, bans added by hand, actions lifted, reports and appeals handled, webhooks, changes to [contributing to the network](/guide/network), and two-step sign-in being turned on or off. Each line says who, when and what, newest first, and marks someone who has since left the team.

It shows **people on your team and your own servers**, never a player: no player id or name, no reason someone typed, no key. It does not show what ServerGuardian staff did on your account. Moderators and viewers cannot see this page.

## Limits

How many people a team can hold depends on your plan, the owner included: 3 on Free, 10 on Pro and 25 on Max. The Team page shows yours. Pending invitations count. You can send a limited number of new invitations an hour.

## Keep it safe

- Give people the **least** they need. A moderator rarely needs more than a moderator.
- **Turn on two-step sign-in** for owners and admins, who can create keys and change rules. Inviting, changing and removing people asks for it too, as creating a key does.
- Every change to the team (an invitation, a new role, a removal) is recorded in ServerGuardian's audit log, and shows on the Activity page.
