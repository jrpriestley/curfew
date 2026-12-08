"""The stylesheet: both routes to dark mode use the same palette."""

import re

from curfew.web.layout import FLOW_SOUNDS, PAGE_STYLE, STATIC


def test_dark_palette_is_defined_once_in_two_places() -> None:
    """The system-dark block and the chosen-dark block must not drift apart."""
    blocks = re.findall(
        r'(?::root:not\(\[data-theme\]\)|:root:is\(\[data-theme="dark"\][^)]*\)) \{([^}]*)\}',
        PAGE_STYLE,
    )
    assert len(blocks) == 2 and blocks[0].split() == blocks[1].split()


def test_the_recorded_sounds_are_served_and_credited(server) -> None:
    """Every recording is served to the screensaver, and SOURCES.md says where it's from."""
    _app, request = server
    sources = (STATIC / "sounds" / "SOURCES.md").read_text()
    assert len(FLOW_SOUNDS) == 12
    for path, sound in FLOW_SOUNDS.items():
        response, _body = request("GET", path, signed_in=False)
        assert response.status == 200 and response.getheader("Content-Type") == "audio/mpeg"
        # The tank's is a long loop (30 s), so its repeat goes unnoticed.
        most = 400_000 if path.endswith("/tank.mp3") else 200_000
        assert f"`{path.rsplit('/', 1)[1]}`" in sources and len(sound) < most


def test_each_class_in_app_css_is_styled_once_for_its_own_page() -> None:
    """The TV's Options panel (flow.js) once took Settings' `tv-options` class, and its
    position pulled every Settings row to one spot: its classes are its own."""
    css = (STATIC / "app.css").read_text()
    assert css.count(".tv-options {") == 1 and ".flow-options {" in css
    assert "flow-options" not in (STATIC.parent / "pages" / "tv.py").read_text()
    assert "'tv-options" not in (STATIC / "flow.js").read_text()
