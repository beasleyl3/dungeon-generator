
function displayRoomInformation(rooms) {
    console.log("\n========== DUNGEON ROOMS ==========\n");

    rooms.forEach(room => {
        console.log(`Room ${room.id}`);
        console.log(`Type: ${room.type}`);
        console.log(`Size: ${room.width} x ${room.height}`);
        console.log(`Description: ${room.description}`);
        console.log("-----------------------------------");
    });
}

module.exports = {
    displayRoomInformation
};
