import re

class LatexUtils:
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
        
        return latex.strip()

    @staticmethod
    def is_valid_latex(latex: str) -> bool:
        """Basic check for LaTeX validity and length"""
        if not latex:
            return False
        if len(latex) < 2:
            return False
        return True
