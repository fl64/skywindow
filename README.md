# Skywindow

*The stars are still there.*

City lights hide them. Skywindow shows you the sky above your own rooftops, wherever you live.

[Open Skywindow](https://fl64.github.io/skywindow/) · [Sources](sources.html)

[![Orion above Paris with a hint showing when the light from Betelgeuse left the star](docs/sky.png)](https://fl64.github.io/skywindow/)

<details>
<summary>Choose your location, floor and view</summary>

![The setup map near the Eiffel Tower with a fifth-floor view facing northeast](docs/setup.png)

Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

</details>

## Run locally

From a clone with Docker Compose installed, run the following command.

```sh
docker compose up -d --build
```

[Open Skywindow locally](http://127.0.0.1:8787/) · [Guide](GUIDE.md) · [Checks](GUIDE.md#checks)

The sky opens without a separate data download. Background services refresh catalogs and orbits. The Milky Way texture and the optional black hole mass table are not included.

[MIT](LICENSE) covers the original code and documentation. [Data and libraries](GUIDE.md#hosting-and-sources) retain their own licenses.
