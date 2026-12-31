# CampusPulse

A campus issue-reporting web app for NUTECH University, written in C++17. Students report problems such as a water leak or a broken light. CampusPulse sends each report to the responsible office, finds the nearest repair team, orders the work by urgency, and escalates anything that misses its deadline, up to the Rector.

Every data structure behind these features is written from scratch for our Data Structures and Algorithms course.

**[Live demo](https://campuspulse-y04x.onrender.com)** (free hosting, so the first visit can take about a minute) · [Data structure map](docs/DSA_MAP.md) · [Demo script](DEMO_SCRIPT.md) · [MIT License](LICENSE)

![Student dashboard](docs/screenshots/student.png)

## Contents

- [Features](#features)
- [Data structures](#data-structures)
- [Run it](#run-it)
- [Demo accounts](#demo-accounts)
- [Tests](#tests)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Hosting](#hosting)
- [Team](#team)
- [License](#license)

## Features

There are two portals, and each accepts only its own accounts: the student portal at `/student/login` and the admin portal at `/admin/login`.

| Role | What they can do |
|---|---|
| **Student** | Report an issue with location autocomplete and a duplicate check, add up to three photos from the camera or a file, join an existing report with "me too", track progress, then confirm the fix or reopen the ticket. Reports can be anonymous. |
| **Office staff** | Work through a queue with the most urgent ticket first, change a ticket's status, and undo a change. An alarm sounds for anything unresolved after 24 hours. |
| **Faculty monitor** | See trends, a heatmap, hotspots and office workload, escalate or reassign tickets, export a monthly CSV, and move the demo clock forward to show escalation live. |
| **Rector** | Compare departments by overdue tickets, delays and on-time rate, escalate the longest delays, and send reminders. |
| **Everyone** | Use the campus guide with walking directions, the live issue map, the DSA Map and the DSA Lab. |

| Office work queue | Rector oversight |
|---|---|
| ![Work queue with its max-heap](docs/screenshots/staff.png) | ![Rector oversight page](docs/screenshots/rector.png) |
| **Operations dashboard** | **Campus guide** |
| ![Operations dashboard](docs/screenshots/monitor.png) | ![Walking directions on the campus map](docs/screenshots/guide_route.png) |

Press **Ctrl + K** for the command palette and **T** to switch between the Light, Dark, Emerald and Ocean Blue themes.

## Data structures

All of these are in [`src/dsa/`](src/dsa). The app does not use `std::unordered_map`, `std::priority_queue` or `std::sort` in their place.

| Structure or algorithm | File | Used for | Cost |
|---|---|---|---|
| Hash map (separate chaining) | `hashmap.hpp` | Tickets by ID, duplicate check, category to office, keyword search | O(1) average |
| Max-heap with a position map | `heap.hpp` | One priority queue per office | O(log n), build O(n) |
| Min-heap | `heap.hpp` | Deadlines, Dijkstra's frontier, top-k hotspots | O(log n), peek O(1) |
| Weighted graph and Dijkstra | `graph.hpp` | Nearest repair team, walking directions | O((V + E) log V) |
| Trie | `trie.hpp` | Location autocomplete | O(L + k) |
| Queue (circular array) | `linear.hpp` | Notifications in arrival order | O(1) |
| Stack | `linear.hpp` | Undo for office staff | O(1) |
| Doubly linked list | `linear.hpp` | Ticket timeline and photos | O(1) append |
| Merge sort | `sorting.hpp` | Sorted lists and tables | O(n log n) |
| Binary search | `sorting.hpp` | Date filters, daily trend | O(log n) |

You can watch them work while you use the app:

- **DSA switch** (top bar, on by default) labels each panel with the structure behind it.
- **DSA Inspector** (bottom left) lists the operations the server ran for your last action, with their Big-O cost.
- **DSA Map** (`/dsa`) shows every structure with its live size, operations and uses.
- **DSA Lab** (`/lab`) animates the heaps, Dijkstra, the trie and the hash map, and runs benchmarks.
- **Server window** prints the same trace for each request. Set `CP_DSA_LOG=0` to turn it off.

| DSA Map | DSA Lab |
|---|---|
| ![DSA Map page](docs/screenshots/dsa_map.png) | ![Max-heap in the DSA Lab](docs/screenshots/lab_heap.png) |

## Run it

First get the code:

```bash
git clone https://github.com/muhammadabdullahali05/CampusPlus-.git
cd CampusPlus-
```

### Windows, no build needed

Double-click `run.bat`. It starts the included `bin\CampusPulse.exe` and opens http://127.0.0.1:5000. Close the server window to stop the app.

### Linux and macOS

```bash
./run.sh
```

The first run builds the app, which needs CMake and a C++17 compiler. Then open http://127.0.0.1:5000.

### Build from source

All libraries are bundled, so the build downloads nothing.

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
./build/CampusPulse        # Visual Studio: build\Release\CampusPulse.exe
```

On Windows, `build.bat` does the same.

### Options

The first run creates `instance/campuspulse.db` with about 120 demo tickets. Add `--reset` to delete the database and start again with fresh demo data.

| Variable | Purpose | Default |
|---|---|---|
| `PORT` | Port to listen on | `5000` |
| `HOST` | Address to listen on | `127.0.0.1` |
| `CP_DB` | Database file | `instance/campuspulse.db` |
| `CP_DSA_LOG` | `0` hides the DSA trace in the server window | on |

## Demo accounts

The password for every account is `demo123`. The sign-in pages also have a button for each account.

| Portal | Role | Username |
|---|---|---|
| Student | Student | `ali`, `faheem`, `student` |
| Admin | Office staff | `maintenance`, `electrical`, `it`, `housekeeping`, `security`, `hostel` |
| Admin | Faculty monitor | `monitor` |
| Admin | Rector | `rector` |

These accounts are for demonstration only. Tickets and staff names are sample data.

## Tests

```bash
ctest --test-dir build -C Release
```

There are 30 GoogleTest tests. They check the data structures against standard-library equivalents (and Dijkstra against Bellman-Ford), and cover the full life of a ticket, escalation, reminders, alarms and recovery after a restart.

## How it works

1. A student submits a report. The hash map checks for an open ticket with the same place and category, and merges the two if it finds one.
2. The category decides the office, and Dijkstra finds that office's nearest team.
3. The ticket joins the office's max-heap by priority, and its deadline joins a min-heap.
4. A background thread checks the earliest deadline every 5 seconds and escalates missed ones.
5. The office marks the ticket resolved, and the student confirms the fix or reopens it.

**Priority:** `P = 10 × S + 3 × min(R, 10) + min(H, 48) / 2 + 5 × C`, where S is severity (1 to 4), R is the number of students who reported it, H is hours waiting, and C is 1 for critical places (Engineering Labs, Examination Hall, Medical Centre).

**Deadlines:** Critical 4 hours, High 24 hours, Medium 72 hours, Low 7 days. Each missed period moves the ticket up a level: office, head of office, faculty monitor, Rector.

**Photos:** The browser shrinks each photo to at most 1600 pixels and saves it again as a JPEG, which also removes any location data. The server checks that the file is a real JPG, PNG or WebP under 3 MB and stores it in SQLite. The camera needs `localhost` or HTTPS.

**Storage:** SQLite keeps the data. On start-up, the tickets are loaded into the in-memory structures.

**Security:** PBKDF2 password hashes, HTTP-only session cookies, role checks, CSRF tokens and parameterised SQL.

**Built with:** C++17, Crow, SQLite, inja, nlohmann/json, CMake and GoogleTest, with plain HTML, CSS and JavaScript plus Chart.js and Motion on the front end.

## Project structure

```
├── src/
│   ├── dsa/          data structures and algorithms
│   ├── engine.*      reports, routing, priority, escalation, search
│   ├── main.cpp      web server, pages and JSON API
│   ├── campus*       campus map data
│   ├── photo.hpp    photo decoding and type check
│   ├── lab.*         DSA Lab traces and benchmarks
│   ├── seed*         demo accounts and tickets
│   ├── db.hpp        SQLite wrapper
│   └── auth.hpp      password hashing
├── tests/            GoogleTest suite
├── templates/        HTML pages
├── static/           CSS, JavaScript, fonts and images
├── third_party/      bundled C++ libraries
├── docs/             data structure map and screenshots
└── bin/              ready-made Windows build
```

To show your own campus photos on the sign-in page, add them to [`static/img/campus/`](static/img/campus/README.txt).

## Hosting

The repository includes a `Dockerfile` and `render.yaml`. To deploy your own copy on [Render](https://render.com), fork the repository, choose **New > Blueprint**, and select your fork.

On the free plan, the app sleeps after 15 minutes without visitors, and the demo data resets whenever the service restarts.

## Team

- Muhammad Abdullah Ali (F25609048)
- Abdullah Faheem Qasim (F25609030)

Data Structures and Algorithms, NUTECH University. Instructor: Ma'am Tabinda.

## License

CampusPulse is released under the [MIT License](LICENSE).

The license covers our own code. Bundled third-party work keeps its own license:

| Component | License |
|---|---|
| Crow, GoogleTest | BSD 3-Clause |
| Asio | Boost Software License 1.0 |
| inja, nlohmann/json, Chart.js, Motion | MIT |
| SQLite | Public domain |
| Lucide icons | ISC |
| Inter font | SIL Open Font License 1.1 |
| Campus map geometry, © OpenStreetMap contributors | ODbL |

The NUTECH name and logo belong to the university and are not covered by the MIT License.
