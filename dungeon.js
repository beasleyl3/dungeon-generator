
const { createRoom, assignRoomType } = require("./rooms");

const WALL = "#";
const FLOOR = " ";
const DOOR = "D";
const OUTSIDE = "_";

function createGrid(width, height) {
    return Array.from(
        { length: height },
        () => Array(width).fill(OUTSIDE)
    );
}

function roomsOverlap(room1, room2) {
    return (
        room1.x - 1 < room2.x + room2.width &&
        room1.x + room1.width + 1 > room2.x &&
        room1.y - 1 < room2.y + room2.height &&
        room1.y + room1.height + 1 > room2.y
    );
}

function createRooms(width, height, roomCount) {
    const rooms = [];
    let attempts = 0;
    let roomId = 1;

    while (rooms.length < roomCount && attempts < roomCount * 100) {
        attempts++;

        const roomWidth = Math.floor(Math.random() * 5) + 4;
        const roomHeight = Math.floor(Math.random() * 5) + 4;

        if (roomWidth > width - 5 || roomHeight > height - 5) {
            continue;
        }

        const x = Math.floor(
            Math.random() * (width - roomWidth - 4)
        ) + 2;

        const y = Math.floor(
            Math.random() * (height - roomHeight - 4)
        ) + 2;

        const newRoom = createRoom(
            x, y, roomWidth, roomHeight, roomId
        );

        if (!rooms.some(room => roomsOverlap(newRoom, room))) {
            rooms.push(newRoom);
            roomId++;
        }
    }

    return rooms;
}

function carveRooms(grid, rooms) {
    rooms.forEach(room => {
        for (let y = room.y; y < room.y + room.height; y++) {
            for (let x = room.x; x < room.x + room.width; x++) {
                grid[y][x] = FLOOR;
            }
        }

        for (let x = room.x - 1; x <= room.x + room.width; x++) {
            grid[room.y - 1][x] = WALL;
            grid[room.y + room.height][x] = WALL;
        }

        for (let y = room.y; y < room.y + room.height; y++) {
            grid[y][room.x - 1] = WALL;
            grid[y][room.x + room.width] = WALL;
        }
    });
}

function getRoomCenter(room) {
    return {
        x: Math.floor(room.x + room.width / 2),
        y: Math.floor(room.y + room.height / 2)
    };
}

function isInsideRoom(x, y, rooms) {
    return rooms.some(room =>
        x >= room.x &&
        x < room.x + room.width &&
        y >= room.y &&
        y < room.y + room.height
    );
}

function shuffle(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}

// Generate possible doorway positions on each room wall.
function getDoorCandidates(room, grid) {
    const candidates = [];
    const height = grid.length;
    const width = grid[0].length;

    const sides = [
        {
            name: "top",
            length: room.width,
            wall: (position) => ({
                x: room.x + position,
                y: room.y - 1
            }),
            outside: (position) => ({
                x: room.x + position,
                y: room.y - 2
            })
        },
        {
            name: "bottom",
            length: room.width,
            wall: (position) => ({
                x: room.x + position,
                y: room.y + room.height
            }),
            outside: (position) => ({
                x: room.x + position,
                y: room.y + room.height + 1
            })
        },
        {
            name: "left",
            length: room.height,
            wall: (position) => ({
                x: room.x - 1,
                y: room.y + position
            }),
            outside: (position) => ({
                x: room.x - 2,
                y: room.y + position
            })
        },
        {
            name: "right",
            length: room.height,
            wall: (position) => ({
                x: room.x + room.width,
                y: room.y + position
            }),
            outside: (position) => ({
                x: room.x + room.width + 1,
                y: room.y + position
            })
        }
    ];

    sides.forEach(side => {
        const center = Math.floor(side.length / 2);

        // Check the center and nearby positions.
        const positions = [
            center,
            center - 1,
            center + 1
        ];

        positions.forEach(position => {
            if (position < 0 || position >= side.length) {
                return;
            }

            const doorWidth =
                position + 1 < side.length && Math.random() < 0.3
                    ? 2
                    : 1;

            const doorCells = [];

            for (let i = 0; i < doorWidth; i++) {
                const cell = side.wall(position + i);

                if (
                    cell.x < 0 ||
                    cell.x >= width ||
                    cell.y < 0 ||
                    cell.y >= height ||
                    grid[cell.y][cell.x] !== WALL
                ) {
                    return;
                }

                doorCells.push(cell);
            }

            const outside = side.outside(position);

            if (
                outside.x < 0 ||
                outside.x >= width ||
                outside.y < 0 ||
                outside.y >= height
            ) {
                return;
            }

            candidates.push({
                outside,
                doorCells
            });
        });
    });

    return shuffle(candidates);
}

// A* pathfinding through available corridor space.
function findPath(grid, start, end, rooms) {
    const height = grid.length;
    const width = grid[0].length;
    const totalCells = width * height;

    const startIndex = start.y * width + start.x;
    const endIndex = end.y * width + end.x;

    const gScore = new Float64Array(totalCells);
    gScore.fill(Infinity);

    const cameFrom = new Int32Array(totalCells);
    cameFrom.fill(-1);

    const openList = [];

    function heuristic(x, y) {
        return Math.abs(x - end.x) + Math.abs(y - end.y);
    }

    gScore[startIndex] = 0;

    openList.push({
        index: startIndex,
        x: start.x,
        y: start.y,
        g: 0,
        f: heuristic(start.x, start.y)
    });

    const directions = [
        { x: 0, y: -1 },
        { x: 0, y: 1 },
        { x: -1, y: 0 },
        { x: 1, y: 0 }
    ];

    while (openList.length > 0) {
        openList.sort((a, b) => a.f - b.f);

        const current = openList.shift();

        if (current.g !== gScore[current.index]) {
            continue;
        }

        if (current.index === endIndex) {
            const path = [];
            let index = endIndex;

            while (index !== -1) {
                path.push({
                    x: index % width,
                    y: Math.floor(index / width)
                });

                index = cameFrom[index];
            }

            return path.reverse();
        }

        for (const direction of directions) {
            const nextX = current.x + direction.x;
            const nextY = current.y + direction.y;

            if (
                nextX < 0 ||
                nextX >= width ||
                nextY < 0 ||
                nextY >= height
            ) {
                continue;
            }

            if (isInsideRoom(nextX, nextY, rooms)) {
                continue;
            }

            const cell = grid[nextY][nextX];

            // Corridors can cross existing corridors, but not walls or doors.
            if (cell !== OUTSIDE && cell !== FLOOR) {
                continue;
            }

            const nextIndex = nextY * width + nextX;

            // Slightly favor reusing existing corridors.
            const movementCost = cell === FLOOR ? 0.8 : 1;
            const tentativeG = current.g + movementCost;

            if (tentativeG < gScore[nextIndex]) {
                cameFrom[nextIndex] = current.index;
                gScore[nextIndex] = tentativeG;

                openList.push({
                    index: nextIndex,
                    x: nextX,
                    y: nextY,
                    g: tentativeG,
                    f: tentativeG + heuristic(nextX, nextY)
                });
            }
        }
    }

    return null;
}

function findBestConnection(grid, roomA, roomB, rooms) {
    const doorsA = getDoorCandidates(roomA, grid);
    const doorsB = getDoorCandidates(roomB, grid);

    let bestConnection = null;

    for (const doorA of doorsA) {
        for (const doorB of doorsB) {
            const path = findPath(
                grid,
                doorA.outside,
                doorB.outside,
                rooms
            );

            if (!path) {
                continue;
            }

            if (
                bestConnection === null ||
                path.length < bestConnection.path.length
            ) {
                bestConnection = {
                    doorA,
                    doorB,
                    path
                };
            }
        }
    }

    return bestConnection;
}

function carveConnection(grid, connection) {
    // Carve the corridor.
    connection.path.forEach(position => {
        if (grid[position.y][position.x] === OUTSIDE) {
            grid[position.y][position.x] = FLOOR;
        }
    });

    // Place the doorways in the room walls.
    connection.doorA.doorCells.forEach(position => {
        grid[position.y][position.x] = DOOR;
    });

    connection.doorB.doorCells.forEach(position => {
        grid[position.y][position.x] = DOOR;
    });
}

// Connect rooms using a nearest-neighbor spanning tree.
function connectRooms(grid, rooms) {
    const connected = new Set([0]);

    while (connected.size < rooms.length) {
        const possibleConnections = [];

        for (const connectedIndex of connected) {
            for (let i = 0; i < rooms.length; i++) {
                if (connected.has(i)) {
                    continue;
                }

                const centerA = getRoomCenter(rooms[connectedIndex]);
                const centerB = getRoomCenter(rooms[i]);

                const distance =
                    Math.abs(centerA.x - centerB.x) +
                    Math.abs(centerA.y - centerB.y);

                possibleConnections.push({
                    from: connectedIndex,
                    to: i,
                    distance
                });
            }
        }

        possibleConnections.sort(
            (a, b) => a.distance - b.distance
        );

        let connectionMade = false;

        for (const option of possibleConnections) {
            const connection = findBestConnection(
                grid,
                rooms[option.from],
                rooms[option.to],
                rooms
            );

            if (connection) {
                carveConnection(grid, connection);
                connected.add(option.to);
                connectionMade = true;
                break;
            }
        }

        if (!connectionMade) {
            throw new Error(
                "Could not connect every room. Try generating a smaller number of rooms."
            );
        }
    }
}

function getRoomSymbol(type) {
    const symbols = {
        Empty: null,
        Treasure: "T",
        Monster: "M",
        Trap: "X",
        Boss: "B"
    };

    return symbols[type];
}

function populateRooms(grid, rooms) {
    rooms.forEach((room, index) => {
        assignRoomType(room, index === rooms.length - 1);

        const center = getRoomCenter(room);
        const symbol = getRoomSymbol(room.type);

        if (symbol) {
            grid[center.y][center.x] = symbol;
        }
    });
}

function generateDungeon(width = 60, height = 30, roomCount = 10) {
    const grid = createGrid(width, height);

    const rooms = createRooms(width, height, roomCount);

    if (rooms.length < 2) {
        throw new Error(
            "Could not generate enough rooms. Try increasing dungeon dimensions."
        );
    }

    carveRooms(grid, rooms);
    connectRooms(grid, rooms);
    populateRooms(grid, rooms);

    const start = getRoomCenter(rooms[0]);
    grid[start.y][start.x] = "S";

    return {
        grid,
        rooms
    };
}

module.exports = {
    generateDungeon
};
