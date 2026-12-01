# Part 2: Client scenarios

## 1. Customers see "Thank you" but some requests never reach staff

First I would find out where the requests are getting lost. I would submit a few test requests myself and follow each one step by step: did the form send it, did the server save it, and did the staff notification go out. I would also check the server logs and the database for real submissions on the days the client mentioned, and the email provider logs for bounces or spam.

A common cause is the form showing "Thank you" before the save actually succeeds, so a failed save looks like a success. Other causes are notification emails going to spam (missing SPF or DKIM), a spam filter or captcha silently dropping requests, or an integration that fails without logging anything. I once found a client's connector had been saving API error pages as if they were real customer records for years, so I always check what actually got stored, not just whether something was stored.

To fix it, I would save the request to the database first and only show "Thank you" after that succeeds. Then I would send the notification separately with retries, and log and alert on any failure. A simple daily check comparing form submissions with what staff received would catch it if it ever happens again.

## 2. Ad leads dropped by half but traffic looks the same

First I would confirm the drop is real and find where leads are counted (the form database, the CRM or the ad platform), because sometimes the leads still arrive but the counting or the sync broke. Then I would submit a test lead myself on desktop and mobile to make sure the form still works end to end.

Next I would check the traffic split. Total traffic can look the same while ad traffic dropped, so I would compare visits from the ads (by UTM tags) this week against last week. Then I would check whether the ads still point to the right landing page, whether the page or form changed recently (a deploy, plugin update or new captcha), and whether the conversion tracking is still firing. Finding the exact day the drop started and matching it to any change usually points to the cause quickly.

## 3. Daily 5 PM email of missed calls not called back

I would pull the call log from the phone system's API, find inbound calls that were missed, and remove any where the store called that number back afterwards. A scheduled job would run at 5 PM in the store's own time zone (so daylight saving time is handled) and send the list by email.

To know it ran every day, each run would write a record with the date, status and number of calls found. The email would go out even when there are zero missed calls, saying so, so silence never means "it did not run." A separate check would alert me if no successful run is recorded by 5:30 PM. I would also make the job safe to retry, so it never sends the same day's email twice.

## 4. Claude suggests turning off Row Level Security to fix a bug

I would say no. Turning off RLS would make the table readable by anyone with the public key, which would expose customer data. It would hide the bug instead of fixing it.

Instead, I would find out why the query fails: which role is making the request, whether the session is missing, and which policy is blocking it. Then I would write the narrow policy that is actually needed, or move the action to the server with proper authentication. I would test it as both a public user and a staff user to make sure only the right people get access. I also keep a rule in CLAUDE.md that RLS must never be disabled, so Claude does not suggest it again.
