# Temporal documentation style guidance

The content included in the Temporal information corpus follows the [Google developer documentation style guide](https://developers.google.com/style) for tone and structure.
In addition, we maintain a set of Temporal-specific style guidelines that override certain aspects of the Google guide.

Vale enforces this in practice through [Std](https://vale.sh/blog/std), Vale's shared library of general-purpose prose rules, plus Temporal's own custom rules in `vale/styles/Temporal` — not by vendoring the Google or Microsoft style packages directly.

We recommend that you use the Vale extension for your IDE. Vale enables you to configure rule sets in its own configuration file, making it useful for defining Temporal's style guidelines.

If you have Visual Studio Code, we recommend using the Vale VSCode extension.

For more information on general style rules, see the rule sets defined in the `vale/styles` configuration files.

#### Capitalization of core terms

Many of Temporal's core terms can be used in a generic way.

To differentiate one of Temporal's core terms from a generic instance of a term, always treat the Temporal term as a proper noun.

Do not capitalize generic versions of Temporal terms. Use generic versions sparingly to avoid confusion.

- Correct: "Next, register the Activity within the Workflow."

- Incorrect: "Next, register the activity within the workflow."

#### Temporal Service, not Cluster

In body prose, refer to the Temporal backend as **Temporal Service**, not **Cluster** or **Temporal Cluster**.

- Correct: "Connect your Temporal Client to the Temporal Service."
- Incorrect: "Connect your Temporal Client to the Temporal Cluster."

This applies to running instances you operate or connect to ("your Temporal Service", "the Temporal Service", "across the Temporal Service").

Exceptions:

- **Multi-Cluster Replication** and other compound terms that include "Cluster" as part of an official name.
- Code, configuration keys, file paths, CLI commands, and API identifiers (for example, `tctl cluster`, `cluster.pem`).
- Quoting third-party or historical text where the source uses "Cluster".

#### Word choice

Prefer common, concrete verbs and nouns.

| Prefer | Instead of |
|--------|------------|
| use | utilize, leverage |
| help | facilitate |
| to | in order to |
| many | numerous, various (when you can be specific, be specific) |

#### Abbreviation of "identifier"

Do not abbreviate the word "identifier" as "ID", "Id", or "id" unless it's part of a Temporal core term. For core terms, the correct abbreviation is "ID", such as in "Workflow ID" or "Activity ID".

- Correct: "You can provide an order identifier or customer identifier as a Workflow ID."

- Incorrect: "You can provide an order Id or customer id as a Workflow Id."

In code (and when quoting or referring to code in text), follow the conventions of each language.

#### En dashes in ranges

Using an en dash (`&ndash;` or the character `–`) for a range of numbers is acceptable.
However, we recommend using _from_, _to_, and _through_ instead of an en dash when possible.

Be consistent.
If you use an en dash in one range, use en dashes in all ranges.
Do not mix words and en dashes (or hyphens, for that matter).

- Correct: "5 to 10 GB"
- Correct: "5–10 GB"
- Correct: "5-10 GB"
- Incorrect: "from 5-10 GB"

#### Infinitive verb forms in headings

Use questions and infinitive verb forms for titles and headings. People tend to word their search queries with infinitive verb forms; aligning our titles with what's commonly searched improves SEO.

- Correct: "How to install Temporal"
- Incorrect: "Installing Temporal"

#### Infinitive verb forms in labels

Treat labels like headings or titles and use infinitive verb forms when possible.

- Correct: "Install Temporal"
- Incorrect: "Installing Temporal"

#### Sentence casing in headings

Use sentence casing for titles and headings.
Sentence casing means that only proper nouns and the first letter of the first word are capitalized.

- Correct: "How to get started with Temporal"
- Incorrect: "How To Get Started With Temporal"

### Python package managers

Show uv and pip commands in synced tabs, with uv first. The site remembers the reader's choice across pages.

````mdx
<Tabs groupId="python-tool" queryString>
<TabItem value="uv" label="uv" default>

```bash
uv add temporalio
```

</TabItem>
<TabItem value="pip" label="pip">

```bash
pip install temporalio
```

</TabItem>
</Tabs>
````

- Use the tabs when the reader installs a package, including an extra such as `"temporalio[opentelemetry]"`, or runs code
  they wrote. Quote package names that contain brackets.
- Use `uv run worker.py` or `uv run python -m package.module` in the uv tab. In the pip tab, activate the virtual
  environment first if the reader is in a new terminal.
- Show only uv when the reader runs code from a clone of `samples-python`, because that repository is a uv project.
- Don't add tabs to Dockerfiles or packaging commands, such as building an AWS Lambda archive.
- In prose next to the tabs, name the package, not the command. Write "install the `mcp` extra," not "run
  `uv add "temporalio-google-adk[mcp]"`."
- Use `python-tool` as the `groupId`. Don't reuse `build-tool`, which Java pages use for Maven and Gradle. A shared
  `groupId` would overwrite the reader's saved Java choice.
