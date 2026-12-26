# Privacy and local data

The CLI stores its data under the selected workbench root. The root contains the project index, project records, task JSON, generated handoff summaries, and Markdown knowledge cards. A registered project path is only a reference; the CLI does not copy or upload the registered project.

Keep personal data outside the source repository. The repository must contain only reusable code, templates, documentation, and synthetic examples. Before publishing, inspect the staged file list and scan the source contents for credentials and private paths.

Do not store passwords, API keys, access tokens, private keys, session cookies, or other credentials in task records, knowledge cards, or project metadata. Avoid unnecessary personal data in examples and issue reports.

The workbench is a local coordination aid. Its lock protects writes made through this CLI; it does not control other editors or agents that directly modify a project. Similar task wording also requires an intent and baseline comparison before a duplicate can be ruled out.
