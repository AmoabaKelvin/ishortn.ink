---
title: "How to Make a QR Code for Microsoft Forms, and Fix One That Isn't Working"
seoTitle: "Microsoft Forms QR Code: Make One and Fix It"
description: "Get the QR code from Collect responses in Microsoft Forms, then fix the usual problems: sign-in screens, closed forms, response limits and a new link every term."
date: "2026-12-31"
tags: ["qr code", "microsoft forms", "schools", "events", "guide"]
published: true
---

Microsoft Forms makes its own QR code. Open the form, select **Collect responses**, choose who can respond, then select the QR code icon and **Download**. You get a .png file you can put on a poster, a slide or a handout.

Most problems with these codes come from the step before the QR icon: who is allowed to respond. This guide covers that setting, why a code that works on your phone asks other people to sign in, the other reasons a form stops accepting responses, and how to keep one printed code working when next term's form replaces this one.

We make iShortn, a link shortener with QR codes. Microsoft's steps come from its own [support pages](https://support.microsoft.com/en-us/forms/send-a-form-and-collect-responses), read on 22 December 2026.

## The short version

1. Open the form and select **Collect responses**.
2. Under who can respond, pick **Anyone can respond** unless you need respondents to sign in.
3. Select the QR code icon, then **Download**.
4. Scan it with a phone that isn't signed in to your Microsoft account before you print.
5. If you'll swap the form later, print a dynamic code that opens the form, so next term's form doesn't need a new code.

## Get the QR code

From Microsoft's article on [sending a form and collecting responses](https://support.microsoft.com/en-us/forms/send-a-form-and-collect-responses):

1. Open your form in Microsoft Forms.
2. Select **Collect responses**.
3. Under **Send and collect responses**, choose who can respond.
4. Select the QR code icon.
5. Select **Download**.

Microsoft says the file saves "as a .png image" and that people "can scan the code on a phone or tablet to access the form." Older guides tell you to select **Share** instead of **Collect responses**. That's the same feature under its old name.

This works with a work or school account and with a personal Microsoft account such as Outlook.com or Hotmail. Some options differ, as the next section explains.

## Choose who can respond before you download

This setting decides whether a scan opens the form or a sign-in screen. Microsoft offers three options:

| Setting | Who can fill it in | Sign-in needed? |
|---|---|---|
| Anyone can respond | Anyone with the link or code | No |
| Only people in my organization can respond | People with a work or school account in your organization | Yes |
| Specific people in my organization can respond | Only the people or groups you name | Yes |

Microsoft's [who can respond article](https://support.microsoft.com/en-us/forms/choose-who-can-fill-out-a-form-or-quiz) is clear about the second option: "All members of your organization can respond, but others cannot, even if they are given the link."

For school accounts, **Only people in my organization can respond** is the default, according to Microsoft's [guide for teachers](https://support.microsoft.com/en-us/education/forms/share-a-form-or-quiz-with-students-in-microsoft-forms). That's right for a quiz in class. It's wrong for a poster at a parents' evening, a church welcome desk or a trade show stand, where most people scanning don't have an account with you.

Two more things to know:

- **File upload questions force sign-in.** Microsoft says file upload "is only available when 'Only people in my organization can respond' or 'Specific people in my organization can respond' is the selected setting." If your form asks for a photo or a document, outsiders can't fill it in.
- **Personal accounts only get Anyone.** The two organization options are only for Microsoft 365 work and school accounts.

## Why it works on your phone and not on theirs

You tested the code and it opened the form. Then people at the event say they get a Microsoft sign-in page, or a screen offering to sell them Office. Both show up in threads on Microsoft's [Q&A forum](https://learn.microsoft.com/en-us/answers/questions/5488931/qr-code-in-forms-not-working).

The usual reason is that your phone is already signed in to Microsoft 365, so the form opens for you whatever the setting says. Everyone else hits the sign-in wall.

Test it the way a stranger would:

- Scan with a phone that has never signed in to your work or school account, or
- Open the form's link in a private browser window on your own phone.

If it asks for a sign-in, go back to **Collect responses**, choose **Anyone can respond**, and check whether the form has a file upload question.

## Other reasons a Microsoft Forms QR code isn't working

If the sign-in setting is right and the code still fails, work through these:

1. **The form isn't accepting responses.** In the form's settings, the **Accept responses** box may be off. Microsoft lets you write the message people see when it's off, so write something useful, like where the new form is.
2. **The end date has passed.** Forms can start and stop collecting responses at a set date and time. A code on a noticeboard keeps getting scanned long after that.
3. **The form hit its response limit.** Forms made with a personal account accept up to 200 responses on a free account and 1,000 on a paid one, according to Microsoft's [limits page](https://support.microsoft.com/en-us/forms/form-question-response-and-character-limits-in-microsoft-forms). A busy sign-in sheet can reach 200. Work and school accounts allow far more.
4. **The form was deleted.** Deleted forms sit in the **Deleted forms** tab until you remove them from there, and you can restore them with **More options** > **Restore**.
5. **The code is for the wrong page.** A code made from a collaboration link, a results page or a response summary opens that page, not a blank form. Make the code from **Collect responses** only.
6. **It loads forever.** People on Microsoft's forum fixed endless loading by clearing the browser cache or trying a different browser. A Microsoft support specialist in the same thread pointed to network problems or account restrictions. If only some phones fail, ask whether they're on school or office Wi-Fi with filtering.
7. **Microsoft blocked the form.** Microsoft's [admin documentation](https://learn.microsoft.com/en-us/microsoft-forms/admin-information) says it runs automated reviews to catch forms that collect sensitive data for phishing, and can block a form from collecting responses for a while. Asking for passwords is the quickest way to trigger it.

For codes that used to scan and now don't, see [why QR codes stop working](/blog/qr-code-stopped-working).

## Do Microsoft Forms QR codes expire?

No. A Microsoft support specialist [answered this on Microsoft's forum](https://learn.microsoft.com/en-us/answers/questions/5438506/do-the-qr-codes-generated-on-microsoft-forms-expir): the codes "do not have an expiration date," and they keep working while the form exists and its sharing settings stay the same. Editing the questions doesn't change the code.

What does change the code is getting a new form. That happens more often than people expect:

- **You copy the form for next term or next year.** Microsoft's [copy a form article](https://support.microsoft.com/en-us/forms/copy-a-form) says only "the questions, format, and layout are copied." The copy is a separate form with its own link and its own QR code. The printed code still opens last term's form.
- **The owner's account is deleted.** When a teacher or employee leaves and their account is deleted, Microsoft's [admin FAQ](https://learn.microsoft.com/en-us/microsoft-forms/admin-information) says "all account-related data will be deleted 30 days after the user has been deleted." Their forms go too, and so does every code printed for them, unless an admin transfers the forms within those 30 days.
- **The form moves to a group.** Microsoft's [move a form article](https://support.microsoft.com/en-us/forms/move-your-form-to-a-group) says the old link "will still work after the form has been moved to a group, as long as the original form owner account still exists." Once that owner is gone for good, the old link stops.

Microsoft has also moved Forms to a new address, `forms.cloud.microsoft`. Links on the old `forms.office.com` address redirect to it, so codes you've already printed still work. Microsoft hasn't said how long the redirect will last.

## Reuse one printed code every term

If the code goes on a classroom door, a church noticeboard, a reception desk or a stack of event flyers, print a code you can point at a different form later. A dynamic code holds a short link, and the short link opens your form. When the new form is ready, you change where the link goes, and every printed code opens the new form.

To make one with iShortn:

1. In Microsoft Forms, select **Collect responses**, choose **Anyone can respond** and select **Copy link**.
2. [Create a free iShortn account](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=microsoft-forms-qr-code), open **QR Codes** and click **New QR Code**.
3. Choose the **Link** type and paste the form link into **Destination URL**.
4. Pick PNG or SVG under **Download as** and click **Generate & Download**.
5. Next term, open the code, choose **Edit QR code** and paste the new form's link into **Destination URL**.

SVG is worth having here. Microsoft only offers a .png, which can blur when someone stretches it to fill an A3 poster. An SVG stays sharp at any size.

On Pro, iShortn checks QR code destinations about once a day and emails you when one returns an error or "not found". A closed form usually still opens a page with your closed message, so the check may not catch that. Update the code when you close the form.

## Scans and responses aren't the same number

Microsoft Forms counts responses. It doesn't count scans. If 30 people come to the welcome desk and you get 4 responses, you can't tell whether people didn't scan, or scanned and gave up at a sign-in screen or a long form.

A dynamic code counts each scan before it opens the form, with the time, a rough location and the device type. Compare scans with responses:

- **Lots of scans, few responses:** people reach the form and give up. Check the sign-in setting, then shorten the form.
- **Few scans:** people don't notice the code or don't bother. Move it to eye level, make it bigger, or say what it's for, such as "Sign in here" or "Book a slot."

Give each poster or table its own code if you want to see which one works. [How to track QR code scans](/blog/how-to-track-qr-code-scans) explains what's counted.

## Attendance and check-in with Microsoft Forms

A code on the board or at the door is a quick way to take attendance or check people in. A few settings make it work better:

- **Record names automatically** by choosing **Only people in my organization can respond**. Microsoft says "respondents must be from your school in order for you to record their names." With **Anyone can respond**, add a name question.
- **Turn on one response per person** in the settings, so nobody signs in twice. It's only available with the organization options.
- **Set an end date and time** so the form stops taking responses when the session ends.
- **Know the limit.** A code can be photographed and sent to a friend who isn't in the room. For a register that has to be watertight, check names in the room too.

For events with outside guests, use **Anyone can respond** with a name and email question. Our [QR codes for events](/solutions/events) page covers the rest of the event day, and [QR codes for teachers](/blog/qr-codes-for-teachers) covers exit tickets and classroom codes.

## Print it so it scans

- **Size.** At least 2 to 3 cm wide on a handout, and bigger the further away people stand. A rough rule is 1 cm of code for every 10 cm of scanning distance. See [QR code size for print](/blog/qr-code-size-for-print).
- **Margin.** Leave a clear white border around the code.
- **A label.** Say what the form is: "Volunteer sign-up," "Feedback," "Register for the January course."
- **A test.** Print one copy at the final size and scan it from where people will stand. Our guide to [testing a QR code](/blog/how-to-check-if-a-qr-code-works) has the full checklist.

Putting the code on a slide? [QR codes in PowerPoint](/blog/qr-code-in-powerpoint) covers Microsoft Forms there too. If you use Google Forms as well, see [QR codes for Google Forms](/blog/qr-code-for-google-form) and [how to shorten a Google Form link](/blog/how-to-shorten-a-google-form-link).

## What iShortn costs

- **Free, no account.** Static codes, PNG or SVG, from our [QR code generator](/qr-code-generator). They never expire, and they can't be changed or counted.
- **Free account.** 5 dynamic codes you can point at a new form at any time, with scan counts, up to 1,000 tracked scans and clicks a month and the last 7 days of history. No ads, no watermark and no expiry date.
- **Pro, $8 a month or $80 a year.** Unlimited dynamic codes, a year of detailed analytics, folders, and codes on your own domain, such as `forms.yourschool.org`.

See [pricing](/pricing) for the full comparison. Churches and charities can see how it fits together on [iShortn for churches and nonprofits](/solutions/churches-and-nonprofits).

## Questions

### How do I create a QR code for a Microsoft Form?

Open the form, select **Collect responses**, choose who can respond, select the QR code icon and click **Download**. The code saves as a .png.

### Why does my Microsoft Forms QR code ask people to sign in?

The form is set to **Only people in my organization can respond**, or it has a file upload question. Switch to **Anyone can respond** and remove the file upload question if outsiders need to fill it in.

### Why does the code work for me but not for others?

Your phone is probably signed in to Microsoft 365. Test with a phone that isn't, or in a private browser window.

### Do Microsoft Forms QR codes expire?

No. They work as long as the form exists and its sharing settings don't change. A copied form gets a new code, and forms are deleted 30 days after their owner's account is.

### Can I use the same QR code for a new form?

Not with Microsoft's code. It always opens the form it was made for. A dynamic code can be pointed at the new form, and the printed code stays the same.

### How many responses can a Microsoft Form take?

Up to 200 on a free personal account and 1,000 on a paid personal account. Work and school accounts allow far more.

## Print one code for the whole year

If the form is for one afternoon, Microsoft's own code is fine. If the code is going on a door, a noticeboard or a term's worth of flyers, make it dynamic now, so the next form doesn't mean a reprint.

**[Create a free account for editable QR codes →](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=microsoft-forms-qr-code)**

5 dynamic QR codes on the free plan, with scan counts, no ads and no expiry date.
