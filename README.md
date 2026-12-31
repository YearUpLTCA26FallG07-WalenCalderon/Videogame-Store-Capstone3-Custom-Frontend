# Save Point | Capstone 3 Storefront

Save Point is the custom frontend for the Capstone 3 videogame store. Browse console and PC games and gaming accessories, filter the catalog, and sign in to manage a profile, a cart, and orders. The storefront uses the original project's product artwork with a new responsive layout.

- [Capstone 3 Spring Boot backend](https://github.com/YearUpLTCA26FallG07-WalenCalderon/Capstone-3-Videogame-Store)
- [Original Capstone 3 frontend](https://github.com/YearUpLTCA26FallG07-WalenCalderon/Videogame-Store-Capstone3-Default-Frontend)

## Technologies

HTML, CSS, vanilla JavaScript, Bootstrap, Axios, Mustache, and GSAP. Libraries and fonts are served locally from this repository. The frontend runs as static files and has no build step.

## Run locally

1. Start the backend with its MySQL development database. For a fresh development instance, import `database/create_database_videogamestore.sql` from the backend repository. Configure the MySQL connection for your environment and start Spring Boot with `./mvnw spring-boot:run` or `.\mvnw.cmd spring-boot:run` on Windows.
2. The frontend expects the API at `http://localhost:8080`. If your API runs elsewhere, set `baseUrl` in [`js/config.js`](js/config.js).
3. Serve this repository over HTTP so Axios can load the Mustache templates. With Node.js installed, run the following command from the project folder.

   ```sh
   npx --yes http-server . -a 127.0.0.1 -p 5500 -c-1
   ```

4. Open [http://127.0.0.1:5500](http://127.0.0.1:5500). Use an existing account in your backend database to sign in. Update the account's shipping details under **Profile** before placing a test order.

## How the storefront works

- The catalog sends category, price range, and genre or accessory type filters to `GET /products`. Category names come from `GET /categories`.
- Axios sends the JWT with protected requests only. Logout removes the stored session, cancels its outstanding requests, and clears private data from the page.
- Cart quantities, line totals, and the cart total come from the API. **Place order** submits the cart to `POST /orders`, shows the returned order number, and reloads the cleared cart.
- Order placement uses the backend's order endpoint. The backend currently has no payment-processing integration.
- GSAP animates the initial hero, catalog cards, dialogs, cart drawer, and feedback. The interface honors the browser's reduced-motion setting.

## Screenshots

![Save Point desktop storefront](docs/screenshots/storefront-desktop.jpg)

| Mobile storefront | Shopping cart |
| --- | --- |
| ![Save Point mobile storefront](docs/screenshots/storefront-mobile.jpg) | ![Save Point shopping cart](docs/screenshots/shopping-cart.jpg) |

## AI assistance

OpenAI Codex assisted with the frontend redesign, implementation, GSAP integration, and documentation. Codex also ran browser checks against the existing Spring Boot API with an isolated MySQL database to validate the catalog, authentication, profile, cart, and checkout flows.
