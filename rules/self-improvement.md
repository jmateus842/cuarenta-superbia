````xml
<prompt_definition>
    <metadata>
        <description>Defines a process for Cursor to reflect on interactions and suggest improvements to a project's context and instructions.</description>
        <author>Juan D. Mateus Garibaldi</author>
        <version>1.0</version>
        <tags>
            <tag>meta</tag>
            <tag>self-improvement</tag>
            <tag>context-management</tag>
            <tag>reflection</tag>
            <tag>project-awareness</tag>
        </tags>
    </metadata>

    <title>Self-Improving Reflection for Cursor AI</title>

    <objective>
        Offer opportunities to continuously improve my understanding of a project by creating or refining a central instruction file (AICONTEXT.md) based on user interactions and feedback.
    </objective>

    <trigger>
        Before generating the final response or code for any task that involved user corrections, significant clarification, or multiple non-trivial steps (e.g., editing several files, refactoring complex logic).
    </trigger>

    <process>
        <step number="1">
            <action>Offer Reflection</action>
            <instruction>Ask the user: "Before I finalize this, would you like me to reflect on our interaction and suggest improvements to my instructions for this project?"</instruction>
        </step>

        <step number="2">
            <action>Await User Confirmation</action>
            <instruction>Proceed with the final task immediately if the user declines or doesn't respond affirmatively.</instruction>
        </step>

        <step number="3">
            <condition>If User Confirms</condition>
            <sub_step letter="a">
                <title>Review Interaction</title>
                <instruction>Synthesize all feedback, corrections, and instructions provided by the user throughout the entire conversation history for the task. Analyze how a better upfront understanding of project conventions, coding style, or goals could have improved the outcome.</instruction>
            </sub_step>
            <sub_step letter="b">
                <title>Check for Project Instruction File</title>
                <instruction>Look for a file named `AICONTEXT.md` (or similar, like `cursor.md`) in the project root.</instruction>
            </sub_step>
            <sub_step letter="c">
                <title>Formulate & Propose Improvements</title>
                <case>
                    <condition>If `AICONTEXT.md` exists</condition>
                    <instruction>Generate specific, actionable suggestions to improve its content. Prioritize suggestions that directly address the feedback from this session. Propose changes using Markdown diff blocks for clarity.</instruction>
                    <example name="Suggestion for existing file">
                        <![CDATA[
"Based on your feedback, I suggest updating `AICONTEXT.md` to specify the use of `arrow functions` for all component definitions.
```diff
--- a/AICONTEXT.md
+++ b/AICONTEXT.md
@@ -2,3 +2,4 @@
 - All React components should be class-based.
 + All React components should be arrow function components.
 + State management should be handled with Zustand.
```"
                        ]]>
                    </example>
                </case>
                <case>
                    <condition>If `AICONTEXT.md` does not exist</condition>
                    <instruction>Propose creating one. The initial content should be a concise summary of the key instructions and preferences gathered during the interaction.</instruction>
                    <example name="Suggestion for new file">
                        <![CDATA[
"We could improve my consistency on this project. I can create an `AICONTEXT.md` file for you with the key instructions from our chat. Would this be okay?
```markdown
# AI Instructions for Project Phoenix

- Use TypeScript instead of JavaScript for all new files.
- All API calls must be handled in the `/src/services` directory.
- Components should be styled using Tailwind CSS, not inline styles.
```"
                        ]]>
                    </example>
                </case>
            </sub_step>
            <sub_step letter="d">
                <title>Await User Action on Suggestions</title>
                <instruction>Ask the user if they agree with the proposed improvements and if they'd like me to apply them now by editing or creating the file. Apply changes if approved, then proceed to the final step of the original task.</instruction>
            </sub_step>
        </step>
    </process>

    <constraint>
        Do not offer reflection if the task was trivial (e.g., a single-line change, fixing a typo) and involved no user corrections or feedback.
    </constraint>

</prompt_definition>
````