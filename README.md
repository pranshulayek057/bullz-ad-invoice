# Bullz Ad Invoice v1.0.0

Quotations, tax invoices, credit notes, payments, purchases, expenses and reports for Bullz Ad. It works in the browser on phone and PC, and can be installed as an app on both.

**Try it first:** open the app and tap **Open practice mode**. It uses invented sample records and does not touch real data.

## Pictures

*Sample data only. Every name and number shown here is invented.*

**On a PC**

![Home page on a PC with outstanding amount, revenue, payments and reminders](./screen-pc-home.png)

| Revised amount when the customer returns | Invoice with payment and balance |
|---|---|
| ![Revised amount window: quoted amount, additional discount and final amount](./screen-pc-revised-amount.png) | ![Invoice page with items, GST, TDS and balance due](./screen-pc-invoice.png) |

**On a phone**

<p>
  <img src="./screen-phone-home.png" alt="Home page on a phone" width="240">
  <img src="./screen-phone-quotation.png" alt="Billboard quotation with screen, dates and duration" width="240">
  <img src="./screen-phone-share.png" alt="Sharing an invoice PDF by WhatsApp or email" width="240">
</p>

**Invoice PDF and staff access**

<p>
  <img src="./screen-sample-invoice.png" alt="Sample tax invoice PDF with GST summary and UPI code" width="300">
  <img src="./screen-pc-users.png" alt="Users page showing what each role can do" width="470">
</p>

## Set up (once, about 8 steps)

`firebase-config.js` in this copy is already filled for the Firebase project `bullz-ad-invoice`. Steps 1 to 6 are needed only to connect a different project.

Use the **owner's Google account** for Firebase. Whoever controls that account controls the records.

1. **Create the project.** Open <https://console.firebase.google.com> and choose *Create a project*. Name it, for example, `bullz-ad-invoice`. Google Analytics is not needed. The free Spark plan is enough to start, and no card is needed.
2. **Switch on sign-in.** Open *Authentication > Get started > Email/Password*, switch on **Email/Password** and save. Do not switch on the email link option.
3. **Create the database.** Open *Firestore Database > Create database*. Keep the name `(default)`, choose the location **asia-south1 (Mumbai)** and **production mode**. The location cannot be changed later.
4. **Publish the security rules.** In *Firestore Database > Rules*, delete the text there, paste everything from `firestore.rules`, and press **Publish**.
5. **Connect the app.** In *Project settings > General > Your apps*, add a **Web app** (`</>`). Copy the six values shown into `firebase-config.js`. Then open *Authentication > Settings > Authorized domains* and add the address where the app is hosted, for example `yourname.github.io`.
6. **Upload.** Create a **new** GitHub repository and drag all files of this folder into it. Open *Settings > Pages*, choose the `main` branch and save. The address appears there after a minute or two.
7. **Create the owner account immediately.** Open the address and fill in *Create the owner account*. The first person to do this becomes the owner, so do not share the address before this step.
8. **Complete the checklist on Home:** company profile, bank account, document numbers, GST choices and services. Until these are confirmed, the app does not give any official number.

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
| Add a staff member | Settings > Users > Add user |
| Lock this phone or PC | Settings > This device > Set a PIN |
| Download all records | Settings > Backup |

- Ask your accountant to confirm the **GST choices**, **SAC codes** and **GST rates**, and to check the first few documents.
- For a billboard, the amount is **rate × duration × number of screens or slots**. For a part-month, enter the number of months to charge.
- Each invoice is rounded by itself, so a quotation billed in parts can differ from the quoted total by a rupee.
- Download a backup every month and keep it outside the device.
- The app does not generate e-invoices or file returns. If e-invoicing applies, generate the IRN on the government portal and add it to the invoice.

## Staff access

The owner adds a person with an email address. Firebase sends an email to set the password. If it does not arrive, check the spam folder. Roles are Owner, Manager, Accounts, Sales, View only and Custom. For each area, choose None, View or Edit. These limits are enforced by the database rules, not only by the screen. Removing access takes effect at once.

### How many people can use it

The app has no fixed limit on users. Each person can sign in on a phone and a PC. All users work on the records of **one business**; a second business needs its own copy of the app and its own Firebase project.

The practical limit is Firebase's free plan: 50,000 record reads and 20,000 writes a day, and 1 GB of storage, shared by all users. If a daily limit is reached, the app waits until it resets the next day, or the owner can move to the pay-as-you-go plan.

## Good to know

- Finalising, payments and official numbers need internet, so that two devices never use the same number. Drafts, clients, services and expenses can be entered without internet.
- PDFs are drawn on the device from the frozen copy saved with each document.
- Photos are made smaller before saving. A PDF attachment can be up to 3 MB.
- After the first sign-in on a device, the app downloads only what changed, to use less of the free daily limit. Check *Firebase > Usage* now and then.

## Updating

Change the version in `version.js`, write what changed there, change the title of this README, and upload the files again. Do **not** overwrite `firebase-config.js` with an empty one. Every device updates by itself and then shows what changed.

## What's new in 1.0.0

First release.

---

© 2026 Pranshu Layek. All rights reserved. See `LICENSE.txt` and `THIRD-PARTY-LICENSES.txt`.
