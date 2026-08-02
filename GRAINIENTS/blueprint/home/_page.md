# Homepage

- URL: `https://grainient.supply/`
- Full-page capture: browser full-page capture exceeded the rendering timeout; the recorded viewport captures preserve the observed visual states.

## Section structure

| No. | Section | Layout | Observed content |
|---:|---|---|---|
| 1 | Fixed navigation | Horizontal header | Brand, Collections, Animated Gradients, Shader Tool, Pricing, Request, FAQ, sign-in, Pro CTA |
| 2 | Hero | Full-width animated scene | “Discover the Best Gradients on the Internet.” and Pro CTA |
| 3 | Category grid | Four columns | Noisy, smooth, animated, and AI gradient categories |
| 4 | Popular Collection | Three-column image cards | Hero Gradients, Shadeshifter, SwiftGlow, Syntone, Ultravibe and more |
| 5 | Product engine | Centered heading + visual canvas | “More than Gradients, A complete Visual Engine” |
| 6 | Tool promotion | Two-column cards | Shader Gradient Tool and Animated Backgrounds |
| 7 | Benefits | Editorial split layout | Quality, animated backgrounds, design, AI art, licensing |
| 8 | Pricing | Two pricing cards | Lifetime Access and Yearly Pro |
| 9 | Testimonials | Quote grid | Designer testimonials |
| 10 | Newsletter + footer | Form and multi-column footer | email capture and informational links |

## Captures

- [Initial viewport](_scroll_00.png)
- [Scrolled visual state](_scroll_01.png)

## Assets

Visible assets were bundled into `public/assets/` for the replica. The browser observed 25 images, 2 videos, and 4 fonts. 28 files downloaded; four font files and three other files failed browser-side asset fetch with `TypeError: Failed to fetch`.

## Outbound navigation

| Trigger | Destination |
|---|---|
| Main “Collections” | `./collections` |
| “Animated Gradients” | `./animated-gradientes` |
| “Shader Tool” | `https://shader.grainient.supply/` |
| “Get Pro Access” / pricing CTAs | `./pricing` |
| “Sign in” | `./sign-in` |
