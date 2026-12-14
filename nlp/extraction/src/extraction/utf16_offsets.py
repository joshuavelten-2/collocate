"""Conversion of Python string offsets into UTF-16 code units (ADR-0003)."""


class Utf16Offsets:
    """Maps code point offsets in one text to UTF-16 code unit offsets.

    Python counts string positions in code points; JavaScript and Java count UTF-16
    code units. The two differ after any character outside the Basic Multilingual
    Plane (e.g. ``𠮷``), which takes two UTF-16 code units.

    :param text: The text whose offsets will be converted.
    """

    def __init__(self, text: str) -> None:
        self._units_before = [0]
        for char in text:
            self._units_before.append(self._units_before[-1] + (2 if ord(char) > 0xFFFF else 1))

    def convert(self, code_point_offset: int) -> int:
        """Convert a code point offset into a UTF-16 code unit offset.

        :param code_point_offset: Offset into the text, counted in code points.
        :return: The same position, counted in UTF-16 code units.
        :raises IndexError: If the offset is negative or lies beyond the end of the text.
        """
        if code_point_offset < 0:
            raise IndexError(f"offset {code_point_offset} is negative")
        return self._units_before[code_point_offset]
