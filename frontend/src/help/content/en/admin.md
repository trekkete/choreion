# Administration

From the main menu (☰), administrators find the **Administration** section.

## Users

- **New user**: email (used to log in), full name, role (_User_, _Editor_, _Administrator_) and an
  initial password.
- Here you edit the details, **disable** an account without deleting it, **set a new password** or
  delete the user.
- At least one active administrator must remain, and you cannot remove your own administrator role.

## Projects

From the project list the administrator **creates** a project, **imports** one from a `.choreion`
file or **deletes** it. To let someone work on a project, assign them from **Users and athletes**
inside the project (see [Settings and users](project-settings)).

## Email (SMTP)

To send password recovery emails, configure the mail server: host, port, user, password, security
(none, STARTTLS or SSL/TLS) and sender. **Send test** checks that it works. The password is stored
encrypted and never shown again.

## Locked projects

If a project stays locked by someone who is no longer editing it, the administrator frees it with
**Unlock**.
