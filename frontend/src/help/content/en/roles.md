# Roles and permissions

Every account has a role. Permissions are always checked by the server, not just by hiding buttons.

| You can…                                               | User (athlete) | Editor | Administrator |
| ------------------------------------------------------ | :------------: | :----: | :-----------: |
| See the projects you are assigned to and play them     |       ✓        |   ✓    |    ✓ (all)    |
| Export the playback as a video or GIF                  |       ✓        |   ✓    |       ✓       |
| Edit pieces, choreographies, athletes and movements    |                |   ✓    |       ✓       |
| Link the project's users to their athletes             |                |   ✓    |       ✓       |
| Save and restore versions, export the `.choreion` file |                |   ✓    |       ✓       |
| Create, import and delete projects                     |                |        |       ✓       |
| Create users and assign them to projects               |                |        |       ✓       |
| Configure email sending (SMTP)                         |                |        |       ✓       |

- **User (athlete)**: read only. If an administrator or editor has linked you to your athlete,
  playback starts in the [athlete view](views), centred on you.
- **Editor**: works on the projects they are assigned to. Editing works only on a computer, after
  entering [edit mode](editing).
- **Administrator**: has all the powers of an editor on every project, plus the
  [management](admin) of users and projects.
