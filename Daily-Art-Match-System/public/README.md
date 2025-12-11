# Daily Art Match (AIC)

**One question → personalized art card.**  
Ask what you feel like seeing today (Portraits / Landscapes / Still Life / Surprise), fetch artworks from the **Art Institute of Chicago (AIC) API**, and show a cute, lightweight card with a “Show another” refresh.

## Use Case (one sentence)
Ask one question → fetch AIC artworks by subject → show a cute card → **Show another**.

**Target users**: art-curious students who want 30-second art bites.

## Project Essentials (links)
- **Source**: (to add)  
- **Live / Pages**: (to add)  
- **Process doc**: (Notion/Doc link to add)  
- **AIC API docs**: https://api.artic.edu/docs/#quick-start

## Data fields (AIC → UI)
Required fields:  
`id, title, artist_title, date_display, image_id, medium_display, place_of_origin, subject_titles, classification_titles, date_start, has_image, color.colorfulness`

- **Image**: `image_id` → IIIF `https://www.artic.edu/iiif/2/{image_id}/full/843,/0/default.jpg`  
- **Title**: `title`  
- **Artist**: `artist_title` (fallback: Unknown)  
- **Year**: `date_display` (age ≈ now - date_start)  
- **Medium**: `medium_display`  
- **Origin**: `place_of_origin`  
- **Subject**: `subject_titles`  
- **Has image**: `has_image=1`

## Single-question mapping (subject keywords)
- **Portraits** → `subject_titles` includes: `Portrait, People, Figure, Woman, Man`
- **Landscapes / Cityscapes** → `Landscape, Seascape, Cityscape`
- **Still Life & Flowers** → `Still life, Flower, Fruit`
- **Surprise me** → only `has_image=1` (no subject filter)

## Today’s Fun Fact templates
- `Created in {date_display}, this work is about {age} years old.`
- `You chose {topic}; this piece fits that theme.`

## MVP
- Single question buttons → fetch (limit=20, has_image=1) → client-side filter → render one card  
- **Show another**: same filters, different item/page

## Credits
Data and images from the **Art Institute of Chicago (AIC) API**.  
Images are public domain where noted by AIC.  


🎯 Core Project Objective

The goal of Daily Art Match is to make exploring art from the Art Institute of Chicago (AIC) API fun, visual, and easy.
This project lets users discover artworks by themes — such as Portraits, Textiles, or Sculptures — through a clean, dynamic webpage.
Each time a user selects a topic, the site fetches real artwork data in real time and displays a small set of curated cards with images, artist names, and short facts.

Main objectives:

🎨 Make museum data accessible — Turn AIC’s public API into an interactive experience that anyone can explore.

🔄 Use live API data — Display fresh artworks each time users choose or refresh a theme.

💡 Encourage learning through interaction — Present short, easy-to-understand art information that sparks curiosity.

🧭 Highlight open data value — Demonstrate how design and code can bring transparency to digital museum collections.