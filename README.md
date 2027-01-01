# Bullz Ad Invoice v1.10.1

Quotations, tax invoices, credit notes, payments, purchases, expenses, reports and staff records for Bullz Ad. It works in the browser on phone and PC, and can be installed as an app on both.

© 2026 Pranshu Layek. All rights reserved. The source is visible only because the app is hosted here. It may not be copied, changed or reused. See [Licence](#licence) and [Privacy](#privacy).

**Try it first:** open the app and tap **Open practice mode**. It uses invented sample records and does not touch real data.

**User guide:** [Bullz-Ad-User-Guide.pdf](./Bullz-Ad-User-Guide.pdf) explains every section in a few words. It also opens from **Help** in the app.

## Pictures

*Sample data only. Every name and number shown here is invented.*

**On a PC**

![Home page on a PC: money to collect, billed, received, paid out, monthly chart and reminders](./screen-pc-home.png)

| Revised amount when the customer returns | Invoice with payment and balance |
|---|---|
| ![Revised amount window: quoted amount, additional discount and final amount](./screen-pc-revised-amount.png) | ![Invoice page with items, GST, TDS and balance due](./screen-pc-invoice.png) |

**On a phone**

<p>
  <img src="./screen-phone-signin.png" alt="Sign-in page on a phone with separate sides for Owner and Staff" width="240">
  <img src="./screen-phone-home.png" alt="Home page on a phone" width="240">
  <img src="./screen-phone-menu.png" alt="Menu that slides in from the left on a phone" width="240">
  <img src="./screen-phone-quotation.png" alt="Billboard quotation with screen, dates and duration" width="240">
  <img src="./screen-phone-share.png" alt="Sharing an invoice PDF by WhatsApp or email" width="240">
</p>

**Invoice PDF and staff access**

<p>
  <img src="./screen-sample-invoice.png" alt="Sample tax invoice PDF with GST summary and UPI code" width="300">
  <img src="./screen-pc-users.png" alt="Users page showing what each role can do" width="470">
</p>

**Staff section, for owners only**

| Attendance and salary of one person | Payment receipt, ready for WhatsApp |
|---|---|
| ![Staff page with attendance calendar and salary](./screen-pc-staff.png) | ![Payment receipt as JPG, PNG or PDF with the message](./screen-pc-staff-receipt.png) |

**Festival look on every page, for example Durga Puja and Diwali**

![Durga Puja look on the Home page and Diwali look on the invoices page](./screen-festival.png)

**Six themes, chosen on each device**

![Black and orange, Light, Royal Blue, Emerald, Sunset and Rose Gold themes](./screen-themes.png)

## Set up (once, about 8 steps)

`firebase-config.js` in this copy is already filled for the Firebase project `bullz-ad-invoice`. Steps 1 to 6 are needed only to connect a different project.

Use the **owner's Google account** for Firebase. Whoever controls that account controls the records.

1. **Create the project.** Open <https://console.firebase.google.com> and choose *Create a project*. Name it, for example, `bullz-ad-invoice`. Google Analytics is not needed. The free Spark plan is enough to start, and no card is needed.
2. **Switch on sign-in.** Open *Authentication > Get started > Email/Password*, switch on **Email/Password** and save. Do not switch on the email link option.
3. **Create the database.** Open *Firestore Database > Create database*. Keep the name `(default)`, choose the location **asia-south1 (Mumbai)** and **production mode**. The location cannot be changed later.
4. **Publish the security rules.** In *Firestore Database > Rules*, delete the text there, paste everything from `firestore.rules`, and press **Publish**.
5. **Connect the app.** In *Project settings > General > Your apps*, add a **Web app** (`</>`). Copy the six values shown into `firebase-config.js`. Then open *Authentication > Settings > Authorized domains* and add the address where the app is hosted, for example `yourname.github.io`.
6. **Upload.** Create a **new** GitHub repository and drag all files of this folder into it. Open *Settings > Pages*, choose the `main` branch and save. The address appears there after a minute or two.
7. **Create the owner account.** Open the address, choose **Sign up > Owner** and fill in the form. The app opens at once.
8. **Fill the box "Set up your app" on Home,** or tap *Skip* and do it later in *Settings*. Bank account and services are optional. The app gives no official number until the company name, document numbers and GST choices are confirmed.

The values in `firebase-config.js` only identify the project. They are not secret. The records are protected by the sign-in and the rules in step 4.

**Hosting:** the files work on any web host. The records are in Firebase, so the web address can change later without losing them. If the app is hosted on another address, add that address in step 5. Firebase Hosting also works; `firebase.json` is included for it.

## Handover guide for the owner

| To do this | Go here |
|---|---|
| Make a quotation | Home > New quotation |
| Change a finalised quotation | Open it > More > Revise |
| Customer returns with a quotation | Open it > Customer accepted |
| Correct an invoice | Open it > More > Cancel and make a corrected copy, or Credit note |
| Record a payment, TDS or advance | Payments > Receive payment |
| Part cash, part UPI | In any payment window, **Add another mode** |
| Correct or delete a payment | Open it > Edit or Delete |
| Ask a client for a payment | Open the client > Request payment |
| See one month in detail | Dashboard above Invoices, Payments, Expenses, Purchases or Staff |
| Set budgets or a target | In the same dashboard |
| PAID, DUE mark and signature | Settings > PDF design, or the switches in the Share window |
| Give a person access to the app | Settings > Users > Invite staff, then Approve |
| Start as a new business owner | Sign up > Owner on the first page |
| Add staff, attendance, work or salary (owner only) | Staff |
| Pay staff and share the receipt (owner only) | Staff > open the person > Pay |
| Restore a deleted record | Settings > Deleted items |
| Bring clients or services from Excel | Clients or Services > Import |
| Change the theme, moving background or festival look | Look button in the header |
| Check for a new version | Settings > Check for updates (PC) or Check for app update (phone) |
| Lock this phone or PC | Settings > This device > Set a PIN. Then the lock button at the top, or Alt+L |
| See one period or a graph | The period drop-down and **Dashboard** above each list |
| Find anything | Search button, or Ctrl+K on a PC |
| Bill a client every month | Open an invoice > More > Make this every month |
| Send files to the accountant | Reports > Export for the accountant |
| Change the PDF design | Settings > PDF design |
| Switch an extra on or off | Settings > Features |
| Choose the boxes on Home | Settings > Boxes on Home |
| Download all records | Settings > Backup and reset |
| Clear everything and start again (owner only) | Settings > Backup and reset > Full reset |

- Ask your accountant to confirm the **GST choices**, **SAC codes** and **GST rates**, and to check the first few documents.
- For a billboard, the amount is **rate × duration × number of screens or slots**. For a part-month, enter the number of months to charge.
- Each invoice is rounded by itself, so a quotation billed in parts can differ from the quoted total by a rupee.
- Download a backup every month and keep it outside the device.
- The app does not generate e-invoices or file returns. If e-invoicing applies, generate the IRN on the government portal and add it to the invoice.

## How staff sign up and sign in

**The easy way: sign up and approve**

1. The owner opens **Users > Invite staff** and sends the message on WhatsApp.
2. The person opens the link, enters a name, an email and a password of their own choice (the company code is filled in already), and sees a number on the screen.
3. The owner sees the request on Home and in **Users**. If the number is the same, he taps **Approve** and chooses a role. The app opens on the other screen by itself.

Signing up gives no access before the owner approves. The database rules enforce this.

**The other way: add by email**

1. The owner opens **Users > Add user**, enters the person's name and email, chooses a role and saves.
2. Firebase sends an email to that address to set a password. If it does not arrive, check the spam folder, or open the user and tap **Send password email**.
3. The app shows the sign-in steps with the app link. The owner can send them on WhatsApp.
4. The person opens the email, chooses a password, opens the app link, chooses **Staff**, and signs in with that email and password.

The sign-in page has two sides, **Owner** and **Staff**. If a person uses the wrong side, the app does not open. It says so and selects the right side. This makes signing in clearer; the access itself is decided by the account and the database rules.

Roles are Owner, Manager, Accounts, Sales, View only and Custom. For each area, choose None, View or Edit. These limits are enforced by the database rules, not only by the screen. To stop access, open the user and tap **Remove access**. It takes effect at once.

## A new business owner

He opens the app, chooses **Sign up > Owner** and fills in the form. **His own new and empty app opens at once, and nobody has to approve it.**

- Every owner has a separate company, with its own records, users, settings and document numbers. The database rules keep the companies apart: no owner or staff member can read another company.
- Staff join a company with its **company code** (in *Users*, and in the invite message). They get access only after its owner approves them.
- To give your own records to another person, invite him as staff and choose the role **Owner** when you approve him.
- All companies on one web address share the free daily limits of the same Firebase project.

For a full handover, also add his Google account as an owner of the Firebase project (*Project settings > Users and permissions*), because whoever controls Firebase controls the records.

## Company logo

Add or change the logo in **Settings > Company profile**. It is used on documents, at the top of the app and on the sign-in page. Empty margins are cut by itself, and a logo with a clear or white background is shown on a white tile. For the sign-in page, a small copy of the logo is readable without signing in. No other company detail is public.

The icon on the home screen or taskbar is part of the app files (`icon-*.png`) and does not follow the logo. A finalised document keeps the logo it had on that day.

## Full reset

**Settings > Backup and reset > Full reset**, only for an owner. It really deletes every record from the database, on every device: documents, payments, clients, purchases, expenses, staff, company profile, settings, document numbers, history and Deleted items.

- What stays: the owner's own sign-in, the record that the app has an owner, and the other users if you choose **Keep access**.
- The app saves a backup file first, and asks for the word RESET and the password.
- If it stops half-way, the app shows **Finish the full reset** to the owner and waits. The free Firebase plan allows 20,000 deletions a day, so a very large database can take more than one day.
- **Restore a backup** on the same page puts the entries of a backup file back in.
- The email sign-ins of removed users stay in *Firebase > Authentication*, without any access. You can delete them there.
- The database rules allow deletion only while a reset is running.

## Delete and restore

- Open a record and choose **More > Delete**, or **Delete** in its menu. **Undo** appears at once, and the record stays in **Settings > Deleted items**, with the name of the person, the time and the reason. **Restore** puts it back.
- Only an owner can delete at first. To allow a staff member, open **Users**, tap the person, choose **Change access** and set *Delete and restore records* to Yes. Set it to No to take it back. The database rules enforce this.
- Payments can be edited or deleted. The number stays the same after an edit and is not used again after a delete, the balance of the invoice, bill or person follows, and the history keeps the old values. Editing needs the permission *Edit payments, cancel finalised records*, and deleting needs *Delete and restore records*.
- Finalised invoices, credit notes and vendor bills are never deleted. They are cancelled, so that every number stays in the records. A client or vendor with documents, and a staff member with payments, can be archived or marked as left.
- **Delete forever** and **Clear all** in Deleted items are only for an owner. They empty the record and its attachments on every device, and cannot be undone. An empty mark stays in the database so that every device removes the record, and the history keeps the name, the person and the time.

## Staff section (owner only)

- **Attendance:** Present, Half day, Paid leave, Absent or Day off for each person, day by day.
- **Work:** tasks with dates, and a separate payment if one applies.
- **Salary:** suggested from attendance, and every amount can be changed before saving. PF, ESI, professional tax and TDS are entered by hand, as advised by the accountant.
- **Payments:** salary, work, advance or bonus, with a receipt number. Advances are adjusted in the balance.
- **Receipts and salary slips:** JPG, PNG or PDF, with WhatsApp sharing.

The database rules refuse these records to every user who is not an owner, including managers. For the same reason, staff payments are not added to Expenses or Reports.

**Users** and **Staff** are different lists. Users can sign in to the app. Staff are the people whose attendance and pay the owner records. A person can be in one list or in both.

### How many people can use it

The app has no fixed limit on users. Each person can sign in on a phone and a PC. Many businesses can use the same address: every owner has a separate company with its own records and staff.

The practical limit is Firebase's free plan: 50,000 record reads and 20,000 writes a day, and 1 GB of storage, shared by all companies and users of the project. If a daily limit is reached, the app waits until it resets the next day, or the owner can move to the pay-as-you-go plan.

## Good to know

- Finalising, payments and official numbers need internet, so that two devices never use the same number. Drafts, clients, services and expenses can be entered without internet.
- PDFs are drawn on the device from the frozen copy saved with each document.
- Photos are made smaller before saving. A PDF attachment can be up to 3 MB.
- After the first sign-in on a device, the app downloads only what changed, to use less of the free daily limit. Check *Firebase > Usage* now and then.

## Updating

Updates are compulsory and install by themselves. When the app opens with internet, it looks for a new version first and opens that one directly. While somebody is working, the new version is downloaded in the background, what is being typed is kept, and the app opens again in the new version. There is nothing to press. A device that is offline updates the next time it opens with internet.

To release an update, change the version and the list of changes in `version.js`, change the title of this README, and upload the files again. Do **not** overwrite `firebase-config.js` with an empty one.

After an update, a window on Home shows 3 to 5 changes, **once to each user** on each device. A first-time visitor does not see it. The list comes from `version.js` and stays readable in *About*. **Check for updates** in Settings checks at once.

In **Auto**, a festival look starts 3 days before the festival and stops when its last day is over. The number of days is `LEAD` in `festive.js`. Festival dates that move each year are filled in the same file for India up to 2028. Where regions keep a festival on different days, both days are covered. Later years need a small update.

If `firestore.rules` changed in a release, publish the new rules in Firebase **before** uploading the files.

## Accountant export and Tally

**Reports > Export for the accountant** makes one file for a period: Excel (one sheet for each list), Word, PDF, or **Excel for Tally**. The Tally file has one line for each ledger of each voucher, with the column names used by TallyPrime (Voucher Date, Voucher Type Name, Voucher Number, Ledger Name, Ledger Amount, Ledger Amount Dr/Cr, Voucher Narration). Debit and credit are equal in each voucher. Create the ledgers in TallyPrime first, and try the import on a copy of the company. Salaries are private to owners and are not in this file.

## Monthly invoices

A draft is made on the chosen day when an owner, or a person who may make invoices and change settings, opens the app. There is no server that works while the app is closed. Nothing is sent by itself.

## What's new in 1.10.1

- Larger menu buttons on a PC. They fit the height of the screen by themselves. The database rules did not change.

## What's new in 1.10.0

- **Month dashboards** in Invoices, Payments, Expenses, Purchases and Staff, and on Home: daily bars, running total with last month, budgets and targets, forecast, insights, payment modes, comparison of two months, and all entries with search and export.
- **Split payments:** one payment in several modes, each with its own account and optional reference. Receipts, reports, exports and the Tally file count each part in its own mode. New reports: *Totals by payment mode* and *Cash and bank book*.
- **Edit and delete payments,** with date and time. An entry that is made later shows both dates.
- **Request a payment** from a client's page, with a "pay before" date, as JPG, PNG or PDF. Payment receipts are also available as JPG and PNG.
- **Marks** PAID, PARTLY PAID, DUE and OVERDUE, and a switch for the signature, for each document.
- **New menu** on PC and phone, with a small version on a PC. Buttons in the header no longer show scroll bars on Windows.
- Older records are not changed. **The database rules changed in this release** (editing and deleting payments).

## What's new in 1.9.0

- **Dashboards:** a large card for each month with a running line, and any figure as cards, bar graph, line graph, pie chart or table. Every list has a Dashboard button.
- **Periods everywhere:** today, yesterday, last 3, 5, 7, 15 or 30 days, this month, last month, financial year, or your own dates. Lists can be sorted by date or amount.
- **Export for the accountant** as Excel, Word, PDF or Excel for Tally. Every report also has Excel, Word, PDF and CSV.
- **Search everything** (Ctrl+K), a **reminder bell**, unpaid invoices by age with a Remind button, **monthly invoices**, **proof photos** on invoices, and several invoices shared, printed, downloaded or marked as paid together.
- **Three PDF designs** with your colour. Numbers, amounts and GST are the same in each.
- **App lock** with a number keypad and a Lock now button, a profile button, and a privacy notice.
- **Everything new is optional:** switch it on or off in **Settings > Features**.
- **The database rules changed in this release** (proof photos on invoices).

## What's new in 1.8.0

- **A new owner signs up by himself.** His own new app opens at once, without any approval, and every owner has separate records.
- Staff sign up with the company code. The owner approves them as before.
- **The database rules changed in this release.** Records made before 1.8.0 stay in the old place in Firebase and are not shown any more.

## What's new in 1.7.3

- An **eye button** in every password box shows or hides what was typed.
- **Full reset** in Settings > Backup and reset, only for an owner: deletes all entries on every device. **Restore a backup** is on the same page.
- **Sign up > Owner** opens the full form to create an owner account. No link is needed: the present owner approves the new owner once in Users.
- **The database rules changed in this release.**

## What's new in 1.6.0

- **Sign in and Sign up** on the first page. Staff sign up by themselves and the owner approves them with one tap. A new owner signs up with a one-time handover link.
- **Delete forever** and **Clear all** in Deleted items, only for an owner.
- The set-up box on Home can be **skipped**. Missing settings are asked for only when the first document is finalised.
- The sign-in steps for a new owner now name the Owner side.
- **The database rules changed in this release.**

## What's new in 1.5.0

- **New Home page:** money to collect, billed, received and paid out, a chart of twelve months (sales, or money in and out), unpaid invoices by age, revenue by type, client and service, accepted quotations, and where the money went.
- **Short summaries** at the top of Quotations, Invoices, Payments, Clients, Purchases, Expenses, Staff and Reports. A tap on a box filters the list.
- **Phone:** a menu that slides in from the top left, a plus button for new records, rows that slide open for Share, Receive, Call or Pay, cards that slide sideways, and a slide to the right to go back.
- **Sign-in page** with separate sides for Owner and Staff.
- **Check for updates** button, and an update notice that each user sees only once.
- The name in the lettering of the Bullz Ad logo, with "TARGET. ENGAGE. DOMINATE." below it.
- Practice mode now has about a year of sample records.
- A short **user guide** as a PDF.
- The database rules did not change in this release.

## What's new in 1.4.0

- The company logo appears at the top of the app and on the sign-in page. It follows the logo in **Settings > Company profile** by itself, on every device. **The database rules changed in this release.**
- New fonts, one for each job: Plus Jakarta Sans for titles and amounts, Inter for text, Barlow for the billboard. Hindi and Bengali stay in Noto Sans. Sizes are now clearly different for titles, amounts, text and notes. Printed documents did not change.
- The top shows "Bullz Ad App" on a phone and "Bullz Ad, PC version" on a computer.

## What was new in 1.3.0

- New dashboard on Home: outstanding, billed, received and open quotations with a comparison to the earlier period, a 12-month chart, revenue by type, outstanding by age, top clients, latest documents, costs and staff.
- Delete and restore, with a separate permission, a reason, history and a Deleted items page. **The database rules changed in this release.**
- After every update, Home shows what changed.
- Festival look: Off, Auto, or one of 15 festivals. Christmas and New Year are included. Auto starts 3 days before a festival and stops when it is over.
- On a phone, windows close when they are pulled down, and the sync status is under More.
- Moving colours, Soft gradient and Fabric pattern now move clearly on every page.

## What was new in 1.2.0

- Staff section for owners: attendance, work, salary, advances and payments, with receipts and salary slips as JPG, PNG or PDF. **The database rules changed in this release.**
- Moving scenes on every page. Each theme has its own scene, with an on/off switch.
- Festival looks for 13 Hindu festivals, shown on every page: Makar Sankranti, Saraswati Puja, Maha Shivaratri, Holi, Ram Navami, Rath Yatra, Raksha Bandhan, Janmashtami, Ganesh Chaturthi, Vishwakarma Puja, Durga Puja and Dussehra, Diwali, and Chhath Puja. The earlier New Year, Eid, Independence Day and Christmas looks were removed.
- Look button in the header for theme, background, animation and festival.
- Sign-in steps to send on WhatsApp after adding a user.

## What was new in 1.1.0

- Compulsory updates that install by themselves, with a countdown if someone is typing.
- Themes: Royal Blue, Emerald, Sunset and Rose Gold, along with Black and orange and Light. Backgrounds: plain, soft gradient, slow-moving colours and fabric pattern.
- Festive looks on the Home page, with on/off switches for festive looks and motion.
- Optional greeting line on quotations and invoices dated on festival days (Settings > Documents and lists).
- Import clients, vendors and services from Excel or CSV.

## What was new in 1.0.0

First release.

## Privacy

The app stores the name, email, role and activity of each user, and the client, vendor and staff details that a company enters. The records are kept in the company's own area of the Firebase database in Mumbai, India, and on the signed-in devices. Only people with access to that company can read them, besides the person who manages the Firebase project. There is no advertising and no tracking. The full notice, with the rights under India's Digital Personal Data Protection Act, 2023, is in the app under **About > Privacy, terms and licences**.

## Licence

© 2026 Pranshu Layek. All rights reserved. This is not open-source software. See [LICENSE.txt](./LICENSE.txt). Fonts, icons and libraries of other authors keep their own licences: [THIRD-PARTY-LICENSES.txt](./THIRD-PARTY-LICENSES.txt).
