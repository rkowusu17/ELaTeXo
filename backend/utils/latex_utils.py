import re

# ── Text-run wrapping ────────────────────────────────────────────────────────
# Connector/prose words short enough (<3 letters) that they wouldn't
# otherwise be recognized as "text" by length alone, but are effectively
# never legitimate bare math variables either.
_TEXT_STOPWORDS = {
    "an", "if", "iff", "or", "is", "as", "to", "of", "in", "on", "at", "we",
    "be", "so", "no", "not", "and", "for", "all", "any", "let", "the",
}

# \command, \command*, or \command{...} — protected from the text-wrapping
# pass below so escaped LaTeX (\sin, \begin{align*}, an existing \text{...})
# is never touched or double-wrapped.
_COMMAND_RE = re.compile(r"\\[a-zA-Z]+\*?(\{[^{}]*\})*")

# Tokenizer for the text-wrapping pass: a run of letters (word), a run of
# whitespace, or any single other character (numbers/operators/punctuation
# are left as individual tokens so they naturally break word runs).
_TOKEN_RE = re.compile(r"[A-Za-z]+(?:'[A-Za-z]+)?|\s+|.", re.DOTALL)
_WORD_RE = re.compile(r"[A-Za-z]+(?:'[A-Za-z]+)?")


def _is_text_like(word: str) -> bool:
    """
    A word counts as prose (vs. a bare math variable like x, y, dx) if it's
    at least 3 letters long, or is a short connector word (if/or/an/...).
    Single letters and unrecognized 2-letter tokens (dx, dy, ab, ...) are
    left alone so real variables and differentials stay italic.
    """
    return len(word) >= 3 or word.lower() in _TEXT_STOPWORDS


class LatexUtils:
    @staticmethod
    def wrap_text_runs(latex: str) -> str:
        """
        Wrap natural-language word runs in \\text{...} so prose embedded in
        an equation (e.g. "x > 0 if y < 1", "for all x in S") renders
        upright with normal spacing, instead of as spaced-out italicized
        single-letter variables — which is what LaTeX math mode does to
        bare words by default.

        Already-escaped regions (\\sin, \\begin{align*}, an existing
        \\text{...}) are shielded first and never touched. What's left is
        walked token by token, merging consecutive "text-like" words
        (see _is_text_like) into a single \\text{...} span. A bare
        single/double-letter token that isn't a connector word (x, c, dx,
        ...) breaks the run instead of being swallowed by it, so
        "for all x in S" becomes "\\text{for all} x \\text{in} S" — the
        variables stay italic and separate from the prose either side.
        """
        if not latex:
            return latex

        protected: list[str] = []

        def _shield(m: re.Match) -> str:
            protected.append(m.group(0))
            return f"\x00{len(protected) - 1}\x00"

        shielded = _COMMAND_RE.sub(_shield, latex)

        out: list[str] = []
        run_words: list[str] = []
        pending_space = ""

        def flush_run():
            if run_words:
                out.append(r"\text{" + " ".join(run_words) + "}")
                run_words.clear()

        for tok in _TOKEN_RE.findall(shielded):
            if _WORD_RE.fullmatch(tok):
                if _is_text_like(tok):
                    if not run_words:
                        out.append(pending_space)
                    pending_space = ""
                    run_words.append(tok)
                    continue
                flush_run()
                out.append(pending_space)
                pending_space = ""
                out.append(tok)
            elif tok.isspace():
                pending_space = tok
            else:
                flush_run()
                out.append(pending_space)
                pending_space = ""
                out.append(tok)

        flush_run()
        out.append(pending_space)

        result = "".join(out)
        return re.sub(r"\x00(\d+)\x00", lambda m: protected[int(m.group(1))], result)

    @staticmethod
    def postprocess(latex: str) -> str:
        """Clean and format LaTeX output"""
        if not latex.strip():
            return ""

        replacements = [
            ('·', r'\cdots'),
            ('ℓ', r'^\ell'),
            (r'\,', ''),
            (r'\!', ''),
            (r'\cdot\cdot', r'\cdot')
        ]

        for old, new in replacements:
            latex = latex.replace(old, new)

        # Strip \mathsf{...} font-style wrapping. Texo emits this when the
        # source PDF renders a variable in a sans-serif font (e.g. Helvetica
        # body text) — it's faithfully reproducing the glyph style it saw,
        # but standard math typesetting uses italic serif for variables
        # regardless of the source document's body font, so unwrap it back
        # to a plain, unstyled token instead of carrying the style through.
        latex = re.sub(r'\\mathsf\s*\{\s*([^{}]*?)\s*\}', r'\1', latex)

        latex = LatexUtils.wrap_text_runs(latex)

        return latex.strip()

    @staticmethod
    def is_valid_latex(latex: str) -> bool:
        """Basic check for LaTeX validity and length"""
        if not latex:
            return False
        if len(latex) < 2:
            return False
        return True
