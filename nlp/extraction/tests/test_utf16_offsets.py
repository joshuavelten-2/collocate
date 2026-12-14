import pytest

from extraction.utf16_offsets import Utf16Offsets


def test_offsets_are_unchanged_in_text_inside_the_bmp():
    offsets = Utf16Offsets("泳ぎを覚える")
    assert [offsets.convert(i) for i in range(7)] == list(range(7))


def test_a_non_bmp_character_counts_as_two_code_units():
    offsets = Utf16Offsets("𠮷野")
    assert [offsets.convert(i) for i in range(3)] == [0, 2, 3]


def test_the_end_of_the_text_is_a_valid_offset():
    assert Utf16Offsets("a😀").convert(2) == 3


def test_empty_text_has_only_offset_zero():
    assert Utf16Offsets("").convert(0) == 0


@pytest.mark.parametrize("offset", [-1, 4])
def test_an_offset_outside_the_text_raises(offset):
    with pytest.raises(IndexError):
        Utf16Offsets("abc").convert(offset)
