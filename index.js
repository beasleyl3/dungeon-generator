
const readline = require("readline");
const { generateDungeon } = require("./dungeon");
const { displayRoomInformation } = require("./descriptions");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function askQuestion(question) {
    return new Promise(resolve => {
        rl.question(question, answer => {
            resolve(answer.trim());
        });
    });
}

function validateNumber(input, minimum, maximum) {
    const number = Number(input);

    if (
        input === "" ||
        !Number.isInteger(number) ||
        number < minimum ||
        number > maximum
    ) {
        return null;
    }

    return number;
}

function displayDungeon(grid) {
    console.log("\n========== GENERATED DUNGEON ==========\n");

    grid.forEach(row => {
        console.log(row.join(""));
    });
}

async function main() {
    console.log("==================================");
    console.log("       DUNGEON GENERATOR");
    console.log("==================================");

    try {
        const widthInput = await askQuestion(
            "\nDungeon width (20-100): "
        );

        const width = validateNumber(widthInput, 20, 100);

        if (width === null) {
            throw new Error("Invalid dungeon width.");
        }

        const heightInput = await askQuestion(
            "Dungeon height (15-60): "
        );

        const height = validateNumber(heightInput, 15, 60);

        if (height === null) {
            throw new Error("Invalid dungeon height.");
        }

        const roomInput = await askQuestion(
            "Number of rooms (2-30): "
        );

        const roomCount = validateNumber(roomInput, 2, 30);

        if (roomCount === null) {
            throw new Error("Invalid room count.");
        }

        const dungeon = generateDungeon(
            width,
            height,
            roomCount
        );

        displayDungeon(dungeon.grid);

        displayRoomInformation(dungeon.rooms);

        console.log("Legend:");
        console.log("# = Wall");
        console.log("D = Doorway");
        console.log("S = Starting Room");
        console.log("T = Treasure Room");
        console.log("M = Monster Room");
        console.log("X = Trap Room");
        console.log("B = Boss Room");
        console.log("Blank space = Room interior or corridor");
        console.log("_ = Outside the dungeon");

    } catch (error) {
        console.error(`\nError: ${error.message}`);
    } finally {
        rl.close();
    }
}

main();
