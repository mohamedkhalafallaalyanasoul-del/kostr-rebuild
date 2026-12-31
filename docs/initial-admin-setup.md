# Initial administrator bootstrap

KOSTR deliberately does not let users grant themselves the `admin` role. The first administrator must be granted once by the Supabase project owner.

1. Create and confirm the administrator's normal KOSTR account through the signup flow.
2. Open the Supabase project's SQL Editor using the project-owner account.
3. Replace the email placeholder below with the exact confirmed account email and run:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'
from auth.users
where lower(email) = lower('ADMIN_ACCOUNT_EMAIL')
on conflict (user_id, role) do nothing;
```

4. Sign out and sign back in to KOSTR, then open `/admin`.

The insert should affect exactly one row. If it affects zero rows, confirm the account exists and its email is verified. If it affects more than one row, stop and resolve the duplicate account data before proceeding.

Do not expose the Supabase service-role key in browser code or send it in chat. The SQL Editor operation is performed by the project owner and is not part of ordinary user registration.
