
from io import BytesIO
from pathlib import Path

from docx import Document
from pypdf import PdfReader


def extract_document(
    filename: str,
    content: bytes
) -> dict:
    """
    Extract text from PDF, DOCX or TXT documents.
    """

    extension = Path(filename).suffix.lower()

    if extension == ".pdf":

        reader = PdfReader(BytesIO(content))

        pages = []

        for page in reader.pages:
            pages.append(page.extract_text() or "")

        extracted_text = "\n\n".join(pages)

        page_count = len(reader.pages)

        extractor = "pypdf"

    elif extension == ".docx":

        document = Document(BytesIO(content))

        paragraphs = [
            paragraph.text
            for paragraph in document.paragraphs
            if paragraph.text.strip()
        ]

        # Include text from tables as well.
        for table in document.tables:
            for row in table.rows:
                for cell in row.cells:
                    if cell.text.strip():
                        paragraphs.append(cell.text)

        extracted_text = "\n\n".join(paragraphs)

        page_count = None

        extractor = "python-docx"

    elif extension == ".txt":

        extracted_text = content.decode("utf-8-sig")

        page_count = None

        extractor = "utf-8"

    else:
        raise ValueError("Unsupported document type")

    extracted_text = extracted_text.strip()

    if not extracted_text:
        raise ValueError(
            "No readable text was found in the document"
        )

    return {
        "text": extracted_text,
        "pageCount": page_count,
        "extractor": extractor,
        "characterCount": len(extracted_text)
    }
