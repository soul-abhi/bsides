"""Sample original, hand-authored geometry onto the non-square JetBrains Mono grid."""

from dataclasses import dataclass
from math import atan2, cos, exp, hypot, pi, sin

from extract_contours import DELHI, LEFT_ORBIT, NASAL, RIGHT_ORBIT, SKULL, YAMUNA, distance


@dataclass(frozen=True)
class Layout:
    columns: int
    rows: int

    @property
    def compact(self):
        return self.columns < 100


# Square reference-space artwork, sampled at JetBrains Mono's 0.6em × 0.92em pitch.
SQUARE = 1254
LAYOUTS = {
    "master": Layout(270, 176),
    "desktop": Layout(172, 112),
    "tablet": Layout(138, 90),
    "mobile": Layout(77, 50),
}

# Stable palette keys keep cell edits small and easy to diff.
PALETTE = {
    "ember": "#9C080E", "blood": "#DD1018", "scarlet": "#FF2525", "signature": "#ED161F",
    "white": "#FFFFFF", "chalk": "#F2F2F2", "silver": "#C7C7C7", "ash": "#A3A3A3",
    "stone": "#727272", "graphite": "#494949", "charcoal": "#292929", "soot": "#151515",
    "ivory": "#F5F1E8", "limestone": "#C9C5BD", "masonry": "#969696",
    "cyan": "#489EAA", "amber": "#BB8D4E", "olive": "#62704B",
}

REGIONS = {
    "targeting_frame": "orbit", "delhi_boundary": "contour", "river": None,
    "india_gate": "highlight", "domed_monument": "highlight", "qutub_minar": "highlight",
    "skull_silhouette": None, "skull_forehead": "texture", "skull_shading": "texture",
    "eye_sockets": None, "nasal_cavity": None, "cheekbones": None, "jaw": None, "teeth": None,
    "crosshair": "pulse", "bsides": None, "signature_s": None, "delhi": None, "year": None,
}


@dataclass(frozen=True)
class Cell:
    glyph: str
    color: str
    region: str
    order: float = 0


def polygon_contains(points, x, y):
    inside = False
    for (ax, ay), (bx, by) in zip(points, points[1:] + points[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            inside = not inside
    return inside


def curve(points, closed=False):
    """Catmull–Rom through the authored anchors; only organic features use smoothing."""
    if closed:
        sequence = [points[-1], *points, points[0], points[1]]
    else:
        sequence = [points[0], *points, points[-1]]
    result = []
    for a, b, c, d in zip(sequence, sequence[1:], sequence[2:], sequence[3:]):
        for t in (0, 1 / 3, 2 / 3):
            result.append(tuple(
                .5 * (2 * j + (-i + k) * t + (2*i - 5*j + 4*k - m) * t*t + (-i + 3*j - 3*k + m) * t**3)
                for i, j, k, m in zip(a, b, c, d)
            ))
    return result + [points[0] if closed else points[-1]]


class Grid:
    def __init__(self, layout):
        self.layout = layout
        self.dx = SQUARE / layout.columns
        self.dy = SQUARE / layout.rows
        self.cells = [[None] * layout.columns for _ in range(layout.rows)]

    def samples(self, left, top, right, bottom):
        for row in range(max(0, int(top / self.dy)), min(self.layout.rows, 1 + int(bottom / self.dy))):
            for col in range(max(0, int(left / self.dx)), min(self.layout.columns, 1 + int(right / self.dx))):
                yield col, row, (col + .5) * self.dx, (row + .5) * self.dy

    def fill(self, points, region, color, glyph="#"):
        xs, ys = zip(*points)
        for col, row, x, y in self.samples(min(xs), min(ys), max(xs), max(ys)):
            if polygon_contains(points, x, y):
                self.cells[row][col] = Cell(glyph, color, region) if glyph != " " else None

    def line(self, points, region, color, glyph=None, *, order=(0, 1)):
        lengths = [hypot(bx - ax, by - ay) for (ax, ay), (bx, by) in zip(points, points[1:])]
        total = sum(lengths) or 1
        written = {}
        elapsed = 0
        for length, ((ax, ay), (bx, by)) in zip(lengths, zip(points, points[1:])):
            dx, dy = (bx - ax) / self.dx, (by - ay) / self.dy
            slope = abs(atan2(dy, abs(dx)))
            structural = "-" if slope < .28 else "|" if slope > 1.15 else "\\" if dx * dy > 0 else "/"
            steps = max(1, int(hypot(dx, dy) * 5))
            for step in range(steps + 1):
                t = step / steps
                x, y = ax + (bx - ax) * t, ay + (by - ay) * t
                col, row = int(x // self.dx), int(y // self.dy)
                if not (0 <= col < self.layout.columns and 0 <= row < self.layout.rows):
                    continue
                deviation = hypot(x / self.dx - col - .5, y / self.dy - row - .5)
                if deviation >= written.get((col, row), 1):
                    continue
                progress = order[0] + (order[1] - order[0]) * (elapsed + length * t) / total
                written[col, row] = deviation
                self.cells[row][col] = Cell(glyph or structural, color, region, progress)
            elapsed += length


def targeting_frame(grid):
    cx, cy = 628, 491
    rx, ry = 454, 420
    region = "targeting_frame"

    def arc(start, end, color, *, radius=1, glyph=None):
        points = [(cx + rx * radius * cos(i * pi / 180), cy + ry * radius * sin(i * pi / 180))
                  for i in range(start, end + 1)]
        grid.line(points if len(points) > 1 else points * 2, region, color, glyph, order=(start / 360, end / 360))

    for start, end, color in (
        (0, 15, "silver"), (16, 59, "blood"), (125, 153, "chalk"),
        (154, 165, "blood"), (166, 185, "silver"), (186, 208, "graphite"),
        (209, 230, "silver"), (231, 263, "blood"), (277, 285, "blood"),
        (286, 322, "graphite"), (323, 341, "chalk"), (342, 360, "stone"),
    ):
        arc(start, end, color)

    if not grid.layout.compact:
        for start, end, radius, color in (
            (12, 49, .923, "stone"), (131, 160, .923, "stone"), (231, 266, .934, "silver"),
            (177, 212, 1.051, "blood"), (214, 225, 1.043, "white"), (239, 266, 1.071, "stone"),
            (302, 323, 1.052, "stone"), (328, 347, 1.049, "blood"), (12, 38, 1.045, "stone"),
        ):
            for angle in range(start, end, 3):
                arc(angle, angle + 1, color, radius=radius)

    for side in (-1, 1):
        x = cx + side * rx
        grid.line([(x - 37, cy), (x + 37, cy)], region, "chalk", "-")
        marker = x + side * 51
        grid.line([(marker, cy), (marker, cy)], region, "scarlet" if side < 0 else "white", ".")
    grid.line([(cx - 44, 71), (cx + 44, 71)], region, "chalk", "-")
    grid.line([(cx, 25), (cx, 105)], region, "chalk", "|")
    grid.line([(cx, 71), (cx, 71)], region, "white", "+")


def geography(grid):
    if not grid.layout.compact:
        inset = [(630 + (x - 630) * .989, 470 + (y - 470) * .989) for x, y in DELHI]
        grid.line(inset, "delhi_boundary", "ember", ".")
    grid.line(DELHI, "delhi_boundary", "blood", "#")
    for col, row, _, _ in grid.samples(230, 75, 1005, 855):
        cell = grid.cells[row][col]
        if cell and cell.region == "delhi_boundary" and cell.glyph == "#" and (col + 2 * row) % 11 < 4:
            grid.cells[row][col] = Cell("#", "scarlet", cell.region, cell.order)


def monuments(grid):
    def line(points, color="limestone", glyph=None):
        grid.line(points, region, color, glyph)

    def bar(x1, x2, y, color="ivory"):
        line([(x1, y), (x2, y)], color, "_")

    def column(x, start, end, color="limestone"):
        line([(x, start), (x, end)], color, "|")

    region = "domed_monument"
    for x, top, end in ((389, 338, 402), (421, 291, 400), (449, 308, 396), (536, 318, 397)):
        line([(x - 8, end), (x - 6, top + 21), (x - 7, top + 15), (x, top + 6),
              (x + 6, top + 15), (x + 5, top + 21), (x + 8, end)], "limestone")
        column(x, top, top + 7, "amber")
        bar(x - 8, x + 8, top + 21)
        bar(x - 6, x + 6, end - 19, "masonry")
    line(curve([(456, 324), (456, 306), (460, 294), (471, 285), (484, 279), (492, 274),
                (501, 279), (515, 286), (525, 296), (529, 307), (529, 324)]), "ivory")
    column(492, 245, 275, "amber")
    for x in (469, 481, 492, 503, 515):
        top = 283 + abs(492 - x) * .56
        line([(492 + (x - 492) * .39, top), (x, 310), (x, 325)], "masonry")
    for y in (323, 334, 345):
        bar(450, 535, y)
    for x in (454, 464, 522, 531):
        column(x, 345, 400)
    line(curve([(474, 398), (474, 365), (481, 354), (492, 345), (504, 355), (512, 365), (512, 399)]), "ivory")
    bar(450, 539, 397, "masonry")

    region = "india_gate"
    # Crown, parapet, cornice and recessed arch, with narrow pilasters at each jamb.
    column(635, 196, 210, "ivory")
    line([(591, 221), (609, 215), (634, 207), (656, 215), (681, 221)], "limestone")
    line([(582, 254), (582, 222), (689, 222), (689, 254)], "ivory")
    for y, x1, x2, color in ((230, 586, 687, "masonry"), (244, 581, 693, "ivory"),
                             (252, 568, 708, "limestone"), (262, 554, 721, "ivory"),
                             (270, 563, 710, "ivory"), (279, 570, 702, "limestone")):
        bar(x1, x2, y, color)
    for x in (595, 610, 660, 675):
        column(x, 227, 246)
    for x in (562, 570, 579, 594, 683, 698, 707, 714):
        column(x, 275, 399, "ivory" if x in (562, 594, 683, 714) else "masonry")
    for y in (308, 323, 342, 365, 387, 399):
        bar(559, 605, y, "masonry" if y in (323, 365) else "limestone")
        bar(673, 718, y, "masonry" if y in (323, 365) else "limestone")
    for offset, color in ((0, "ivory"), (8, "masonry")):
        line(curve([(609 - offset, 400), (609 - offset, 318), (615 - offset, 302),
                    (625 - offset / 2, 290 - offset), (638, 287 - offset),
                    (651 + offset / 2, 293 - offset), (660 + offset, 306), (667 + offset, 321),
                    (667 + offset, 400)]), color)
    for x in (581, 696):
        line([(x, 286), (x - 6, 296), (x, 304), (x + 5, 296), (x, 286)], "ivory")

    region = "qutub_minar"
    levels = ((155, 194, 6, 9), (194, 236, 9, 12), (236, 291, 12, 17), (291, 397, 17, 33))
    for top, bottom, upper, lower in levels:
        for side in (-1, 1):
            line([(807 + side * upper, top), (807 + side * lower, bottom)], "ivory")
            line([(807 + side * upper * .43, top + 3), (807 + side * lower * .54, bottom)], "masonry", "|")
        for y in range(top + 17, bottom - 5, 17):
            line([(806, y), (807, y)], "amber", ":")
    for _, bottom, _, lower in levels[:-1]:
        line([(807 - lower - 13, bottom - 4), (807 + lower + 13, bottom - 4)], "ivory", "=")
        bar(807 - lower - 9, 807 + lower + 9, bottom + 6, "limestone")
    bar(795, 819, 155)
    bar(773, 840, 388, "masonry")


def light(distance_to_ridge, radius):
    return exp(-(distance_to_ridge / radius) ** 2)


def skull(grid):
    outer, left, right, nasal = (curve(points, True) for points in (SKULL, LEFT_ORBIT, RIGHT_ORBIT, NASAL))
    mouth = curve([(540, 649), (582, 638), (631, 642), (682, 637), (727, 649), (731, 697),
                   (710, 730), (677, 745), (633, 751), (588, 745), (554, 731), (535, 697)], True)

    for col, row, x, y in grid.samples(396, 385, 866, 784):
        if not polygon_contains(outer, x, y):
            continue
        if any(polygon_contains(shape, x, y) for shape in (left, right, nasal, mouth)):
            grid.cells[row][col] = None
            continue

        edge = distance(x, y, outer)[0]
        orbit = min(distance(x, y, left)[0], distance(x, y, right)[0])
        nose = distance(x, y, nasal)[0]
        bite = distance(x, y, mouth)[0]
        lateral = abs(x - 632)
        region = "skull_shading"
        # Wide bands follow the underlying bone instead of sprinkling random bright cells.
        shade = .11 + .14 * light(lateral, 156) + .18 * light(edge - 5, 8)
        if y < 482:
            region = "skull_forehead"
            brow = 439 + .0011 * (lateral - 127) ** 2
            shade += .53 * light(y - brow, 25) + .17 * light(y - 409, 20)
        if orbit < 20:
            region = "eye_sockets"
            shade += (.54 if y < 495 or y > 542 else .30) * light(orbit - 6, 10)
        if 535 < y < 631:
            cheek = 571 + .0014 * (lateral - 151) ** 2
            shade += .64 * light(y - cheek, 18) * light(lateral - 132, 80)
            if lateral > 61 and orbit >= 20:
                region = "cheekbones"
        if 519 < y < 648 and nose < 25:
            region = "nasal_cavity"
            shade += .50 * light(nose - 7, 11)
        if y > 631:
            region = "jaw"
            shade += .23 * light(edge - 9, 14) + .22 * light(bite - 6, 11)
            shade += .15 * light(y - 751, 12) * light(lateral - 51, 45)
            shade *= max(.19, 1 - max(0, y - 736) / 56)
        shade += .10 * sin(x * .18 + y * .31) * cos(x * .28 - y * .11)
        shade += .055 * sin((x - 630) * .78 / (1 + (y - 400) / 180))
        if edge < max(4.5, grid.dx * .7) and region == "skull_shading":
            region = "skull_silhouette"

        bands = ((.89, "@", "white"), (.74, "#", "chalk"), (.62, "8", "silver"),
                 (.50, "O", "ash"), (.38, "x", "stone"), (.27, "+", "graphite"),
                 (.16, ":", "stone"), (.08, ".", "graphite"))
        for cut, glyph, color in bands:
            if shade >= cut:
                grid.cells[row][col] = Cell(glyph, color, region)
                break

    if grid.layout.compact:
        grid.line(curve([(414, 476), (411, 504), (415, 534), (411, 565)]), "skull_silhouette", "stone")
        grid.line(curve([(845, 474), (846, 509), (841, 537), (848, 562)]), "skull_silhouette", "stone")

    # Separate sockets for each tooth, with a bowed upper bite and shorter lower incisors.
    count = 8 if grid.layout.compact else 12
    pitch = 170 / count
    for i in range(count):
        x = 548 + (i + .5) * pitch
        side = abs(x - 633) / 85
        upper = 646 + 19 * side**1.8
        tip = 687 + 10 * side**1.6
        width = pitch * (.70 if side > .48 else .81)
        grid.fill([(x-width/2, upper+6), (x-width*.30, upper), (x+width*.34, upper+1),
                   (x+width/2, tip-4), (x+width*.28, tip), (x-width*.34, tip-1)],
                  "teeth", "ash", "0" if side > .5 else "8")
        grid.fill([(x-width*.32, upper+10), (x+width*.31, upper+10), (x+width*.28, tip-7),
                   (x-width*.28, tip-7)], "teeth", "chalk" if side < .6 else "silver", "H")

        top = tip + 13
        root = 733 - 16 * side**1.7
        grid.fill([(x-width*.39, top+2), (x+width*.36, top), (x+width*.48, root-5),
                   (x+width*.22, root), (x-width*.25, root), (x-width*.48, root-5)],
                  "teeth", "silver" if side < .67 else "ash", "H" if side < .6 else "0")


def river_and_sight(grid):
    points = curve(YAMUNA)
    if not grid.layout.compact:
        grid.line([(x + grid.dx * .9, y) for x, y in points], "river", "cyan", ".")
    grid.line(points, "river", "ivory")

    cx, cy = 633, 426
    radius = 33
    grid.line([(cx - 82, cy), (cx + 81, cy)], "crosshair", "blood", "-")
    grid.line([(cx, cy - 78), (cx, cy + 78)], "crosshair", "blood", "|")
    grid.line([(cx + radius*cos(i*pi/24), cy + radius*sin(i*pi/24)) for i in range(49)], "crosshair", "scarlet")
    grid.line([(cx, cy), (cx, cy)], "crosshair", "scarlet", "+")


# Polygon letterforms in local coordinates; counters are cut out as real spaces.
WORDMARK = {
    "B": ([(0, 0), (83, 0), (106, 14), (106, 33), (90, 43), (110, 53), (110, 73), (88, 85), (0, 85)],
          [[(23, 17), (78, 17), (84, 22), (84, 29), (78, 34), (23, 34)],
           [(23, 51), (80, 51), (87, 56), (87, 64), (79, 69), (23, 69)]]),
    "S": ([(17, 0), (110, 0), (110, 18), (30, 18), (22, 23), (22, 30), (28, 34), (91, 34),
           (108, 46), (108, 72), (90, 85), (0, 85), (0, 67), (78, 67), (86, 62), (86, 55),
           (79, 51), (17, 51), (0, 40), (0, 13)], []),
    "I": ([(0, 0), (24, 0), (24, 85), (0, 85)], []),
    "D": ([(0, 0), (79, 0), (108, 20), (108, 65), (79, 85), (0, 85)],
          [[(23, 17), (70, 17), (85, 28), (85, 58), (70, 68), (23, 68)]]),
    "E": ([(0, 0), (104, 0), (104, 17), (23, 17), (23, 33), (86, 33), (86, 50),
           (23, 50), (23, 68), (104, 68), (104, 85), (0, 85)], []),
}

CAPTIONS = {
    "D": ("11110", "10001", "10001", "10001", "11110"),
    "E": ("11111", "10000", "11110", "10000", "11111"),
    "L": ("10000", "10000", "10000", "10000", "11111"),
    "H": ("10001", "10001", "11111", "10001", "10001"),
    "I": ("1", "1", "1", "1", "1"),
    "2": ("01110", "10001", "00010", "01100", "11111"),
    "0": ("01110", "10011", "10101", "11001", "01110"),
    "7": ("11111", "00010", "00100", "01000", "01000"),
}

NARROW_CAPTIONS = {
    "D": ("110", "101", "110"), "E": ("111", "110", "111"),
    "L": ("100", "100", "111"), "H": ("101", "111", "101"), "I": ("1", "1", "1"),
}


def branding(grid):
    layout = grid.layout
    cx = 627
    scale = 1.09
    start = 214

    def letter(points, offset, stretch):
        return [(start + (offset + x * stretch + (85 - y) * .31) * scale, 879 + y * 1.47)
                for x, y in points]

    # The oversized red signature is the second letter of BSIDES.
    for name, offset, stretch in (("B", 0, 1.12), ("I", 301, 1.5), ("D", 357, 1.2),
                                  ("E", 505, 1.18), ("S", 652, 1.05)):
        outline, counters = WORDMARK[name]
        grid.fill(letter(outline, offset, stretch), "bsides", "white")
        for counter in counters:
            grid.fill(letter(counter, offset, stretch), "bsides", "soot", " ")

    # Two opposing sweeps and two counters form the red S in the original lockup.
    mark = curve([(225, 28), (213, 2), (184, -11), (149, -9), (120, 10), (112, 38),
                  (123, 58), (153, 78), (174, 89), (181, 106), (171, 120), (147, 128),
                  (122, 125), (108, 115), (93, 119), (115, 140), (149, 147), (181, 137),
                  (202, 117), (205, 92), (194, 74), (166, 56), (145, 44), (142, 28),
                  (151, 14), (175, 9), (196, 15), (205, 32)], True)

    def place(points):
        return [(start + (178 + (x - 146) * 1.25) * scale, 852 + (y - 13) * 1.31) for x, y in points]

    grid.fill(place(mark), "signature_s", "signature")
    for x, y in ((172, 32), (147, 105)):
        grid.fill(place([(x+11*cos(i*pi/8), y+11*sin(i*pi/8)) for i in range(16)]), "signature_s", "scarlet", "8")

    def caption(text, region, color, top, target_width, brackets=False):
        alphabet = NARROW_CAPTIONS if layout.compact else CAPTIONS
        glyph_width = sum(len(alphabet[c][0]) for c in text)
        spacing = max(2, round((target_width / grid.dx - glyph_width) / (len(text) - 1)))
        width = glyph_width + spacing * (len(text) - 1)
        height = len(alphabet[text[0]])
        top_row = min(layout.rows - height, round(top / grid.dy - .5))
        first_column = (layout.columns - width) // 2
        x = first_column
        for c in text:
            rows = alphabet[c]
            for i, line in enumerate(rows):
                for j, bit in enumerate(line):
                    if bit == "1":
                        grid.cells[top_row + i][x + j] = Cell("#", color, region)
            x += len(rows[0]) + spacing
        if brackets:
            gap = max(2, round(24 / grid.dx))
            for x, cap in ((first_column - gap, "["), (first_column + width + gap - 1, "]")):
                for i in range(height):
                    grid.cells[top_row + i][x] = Cell(cap if i in (0, height - 1) else "|", "blood", region)
        return width * grid.dx / 2

    caption("DELHI", "delhi", "chalk", 1029, 312)
    # The smallest grid keeps the digits themselves legible at normal phone zoom.
    if layout.compact:
        text = "[ 2 0 2 7 ]"
        start_col = (layout.columns - len(text)) // 2
        year_row = round(1138 / grid.dy - .5)
        for i, char in enumerate(text):
            if char != " ":
                grid.cells[year_row][start_col + i] = Cell(char, "scarlet", "year")
        return

    half = caption("2027", "year", "scarlet", 1095, 174, brackets=True)
    for side in (-1, 1):
        grid.line([(cx + side * 440, 965), (cx + side * 440, 1040), (cx + side * 349, 1040)],
                  "targeting_frame", "blood")
        grid.line([(cx + side * 349, 1040), (cx + side * 303, 1093), (cx + side * 220, 1093)],
                  "targeting_frame", "chalk")
        grid.line([(cx + side * 220, 1093), (cx + side * 205, 1105), (cx + side * (half + 48), 1105)],
                  "targeting_frame", "blood")
        grid.line([(cx + side * 417, 957), (cx + side * 440, 957), (cx + side * 440, 983)],
                  "targeting_frame", "silver")
        for offset in range(0, 81, 14):
            grid.line([(cx + side * (322 - offset), 1053), (cx + side * (310 - offset), 1068)],
                      "targeting_frame", "chalk")
    grid.line([(cx, 1148), (cx, 1187)], "targeting_frame", "blood", "|")


def reconstruct(layout):
    grid = Grid(layout)
    targeting_frame(grid)
    geography(grid)
    monuments(grid)
    skull(grid)
    river_and_sight(grid)
    branding(grid)
    return grid.cells
