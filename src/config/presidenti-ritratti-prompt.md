# Ritratti dei presidenti: prompt per un generatore di immagini

I ritratti in `public/presidenti/*.jpg` sono render 3D cartoon quadrati (1024×1024).
Per rifarne uno, genera l'immagine con un'IA di immagini usando i prompt qui sotto, salvala quadrata
(SVG, PNG, JPG o WebP) in `public/presidenti/` e aggiorna il campo `portrait` della carta in
`src/config/presidenti.json` (es. `"/presidenti/A-neg-01.jpg"`).

## Stile comune (da mettere in ogni prompt)

> Stylized 3D cartoon CGI portrait, modern animated feature film style, soft rounded surfaces, thick sculpted hair locks,
> big expressive eyes, soft diffused studio lighting, subtle rim light, neutral gray-beige gradient background,
> head and shoulders, centered, facing the camera, square format, no text, no logo.

## Prompt per presidente

| Carta | Prompt (da aggiungere allo stile comune) |
| --- | --- |
| A-neg-01 · Ottavio Spilorci | 71-year-old Italian man, stingy and suspicious, bald head with gray side fringe, round black glasses, thin gray mustache, frowning, furrowed brows, navy suit with burgundy tie, parking-lot tycoon |
| A-neu-01 · Giuliana Ferretti | 54-year-old Italian woman, former bank executive, composed and neutral expression, auburn bob with a gray streak, pearl earrings, gray blazer over cream blouse |
| A-pos-01 · Viktor Stallmann | 48-year-old German man, logistics magnate, confident big smile, blond slicked-back hair, short stubble beard, blue eyes, open white shirt collar, navy blazer |
| B-neg-01 · Rodolfo Taccagni | 66-year-old Italian man, discount store chain owner, grumpy scowl, comb-over gray hair, very bushy eyebrows, double chin, large nose, cheap brown jacket with a yellow name badge |
| B-neu-01 · Carlo Bilancini | 58-year-old Italian man, meticulous accountant, neutral expression, salt-and-pepper side-parted hair, rectangular black glasses, gray suit, blue tie, pen in breast pocket |
| B-pos-01 · Thomas Reinholt | 39-year-old Danish man, video game startup founder, cheerful laugh, messy light-brown hair, full ginger beard, blue eyes, teal hoodie, headphones around the neck |
| C-neg-01 · Gino Lesinetti | 63-year-old Italian man, cunning penny-pincher, squinting eyes and sly smirk, brown flat cap, scruffy gray stubble beard, olive cardigan |
| C-neu-01 · Franca Moderati | 61-year-old Italian woman, textile entrepreneur, calm gentle smile, silver hair in a bun, gold earrings, striped mustard silk scarf, plum sweater |
| C-pos-01 · Bruno Fiduciari | 52-year-old Italian man, former striker of the club now its owner, athletic, huge warm smile, short dark hair graying at the temples, blue-and-white striped club scarf, dark jacket |
| D-neg-01 · Tonino Spicci | 74-year-old Italian man, furniture shop owner who runs the stadium bar, grumpy, sparse white hair, huge white walrus mustache, bushy white eyebrows, pencil behind the ear, brown vest over white shirt |
| D-neu-01 · Rosa Paesani | 50-year-old Italian woman, two-term town mayor, serene smile, long straight dark-brown hair, green eyes, navy blazer, Italian tricolor mayor sash across the chest |
| D-pos-01 · Ettore Generosi | 45-year-old Argentine man, wine exporter, generous and warm, big open smile, wavy dark hair, neatly trimmed black beard, wine-red jacket, gold pocket square |

Suggerimento: se il generatore lo permette, usa lo stesso seed o un'immagine di riferimento per tenere lo stile uniforme tra le 12 carte.
