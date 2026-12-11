# Plan: User Web App and Admin Panel tasks

## Overview

| # | Task | Frontend | Backend |
|---|------|----------|---------|
| Web 1 | Heat map colour filter | Yes | No |
| Web 2 | Google Autocomplete in map search | Yes | No (Google key setup only) |
| Admin 1 | Rename "Interests" | Yes | No |
| Admin 2 | Emails with login details (new user and password change) | No | **Yes** |
| Admin 3 | More athlete filters | Yes | **Yes** |
| Admin 4 | Highlight searched text | Yes | No |

## Frontend plan

**Web 1. Heat map colour filter**
- Make the map legend clickable, one chip per colour: Blue, Green, Orange, Red.
- Turning a colour off hides the places in that player-count range.
- The colour of a place follows its own player count. Where several close towns blend into one hotter spot, the filter still goes by each town.

**Web 2. Google Autocomplete**
- Replace the built-in place list with Google suggestions, limited to the US, Canada and Australia.
- Picking a suggestion moves the map there and searches around it, as today.
- States and provinces keep the centre points already agreed.
- Needed first: enable "Places API (New)" on the Google Maps key, with billing on. Google charges per use.

**Admin 1. Rename "Interests"**
- Athlete table: rename the "Interests" column to "Requests".
- Athlete details page: rename the "Interests" button and its page to "Change Requests".

**Admin 3. Filters**
- Filter by the table columns only: Position (pick several), Age (from / to) and Requests. Athlete (search) and Status (All / Active / Archived tabs) already work.
- Also fix the position list, which currently holds basketball positions.

**Admin 4. Highlight**
- Reuse the highlight from the user web app on the athlete name.

## Backend guide

**1. Invitation email** (admin creates a user)
- What: the welcome email should include the login email, the password the admin set, and the link to the user web app.
- Where: the "create user" step in the user feature, and the "user onboarding" email template.
- Note: a welcome email is already sent today, just without these details.

**2. Password change email** (admin edits a user)
- What: when the admin changes a user's password, email the user the new password and the web app link.
- Where: the "update user" step in the user feature, with a new email template.
- Only send it when the password was actually changed, not on other edits.

**3. Athlete filters**

Endpoint: **`GET /api/athlete`** (the admin athlete list)

| Column | Send as | Works today? | Backend to do |
|---|---|---|---|
| Athlete (name) | `search` | Yes | Nothing |
| Position (several) | `position` | One only | Accept several |
| Age | `minAge`, `maxAge` | Partly | Fix: "18 to 18" misses most 18 year olds |
| Requests | `hasRequests` (yes / no) | No | Add |
| Status | `active` | Yes | Nothing |

## Suggested order

Admin 1, Admin 4, Web 1, Web 2, then Admin 2 and 3 as the backend becomes ready (the screen work for Admin 3 can start earlier).
