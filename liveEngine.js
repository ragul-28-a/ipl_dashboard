// liveEngine.js
// This script simulates a real-time IPL match API.
// It exposes a global variable `window.LiveMatchAPI` that the frontend can query.

(function() {
    // Initial Match State
    let gameState = {
        status: "LIVE",
        team1: { name: "CSK", fullname: "Chennai Super Kings", runs: 174, wickets: 4, overs: 18.2 },
        team2: { name: "RCB", fullname: "Royal Challengers Bangalore", runs: 0, wickets: 0, overs: 0.0, isBatting: false },
        currentInnings: 1,
        recentBalls: [1, 0, 4, 6],
        lastEvent: "SIX!",
        commentary: [
            { over: "18.2", text: "Siraj to Dube, <strong>SIX!</strong> Massive! Right into the second tier." },
            { over: "18.1", text: "Siraj to Dube, <strong>FOUR!</strong> Pulled away powerfully through mid-wicket." },
            { over: "18.0", text: "Wait at the crease, dot ball." },
            { over: "17.6", text: "Dayal to Dube, 1 run, pushed to long-on." }
        ],
        standings: [
            { team: "RR", matches: 12, pts: 18, nrr: "+0.85" },
            { team: "CSK", matches: 11, pts: 14, nrr: "+0.62" },
            { team: "RCB", matches: 12, pts: 14, nrr: "+0.45" },
            { team: "MI", matches: 12, pts: 12, nrr: "+0.11" }
        ]
    };

    const runProbabilities = [
        { runs: 0, prob: 0.35 },
        { runs: 1, prob: 0.35 },
        { runs: 2, prob: 0.08 },
        { runs: 3, prob: 0.02 },
        { runs: 4, prob: 0.12 },
        { runs: 6, prob: 0.05 },
        { runs: 'W', prob: 0.03 }
    ];

    function getRandomEvent() {
        const rand = Math.random();
        let cumulative = 0;
        for (let outcome of runProbabilities) {
            cumulative += outcome.prob;
            if (rand <= cumulative) return outcome.runs;
        }
        return 1;
    }

    function addBallToOvers(oversStr) {
        let overs = parseFloat(oversStr);
        let completedOvers = Math.floor(overs);
        let balls = Math.round((overs - completedOvers) * 10);
        
        balls += 1;
        if (balls === 6) {
            completedOvers += 1;
            balls = 0;
        }
        return `${completedOvers}.${balls}`;
    }

    // Engine ticking logic
    function tickMatch() {
        if (gameState.currentInnings > 2 || (gameState.currentInnings === 2 && gameState.team2.runs > gameState.team1.runs)) {
            gameState.status = "COMPLETED";
            return;
        }

        let battingTeam = gameState.currentInnings === 1 ? gameState.team1 : gameState.team2;
        let bowlingTeam = gameState.currentInnings === 1 ? gameState.team2 : gameState.team1;

        if (parseFloat(battingTeam.overs) >= 20.0 || battingTeam.wickets >= 10) {
            if (gameState.currentInnings === 1) {
                gameState.currentInnings = 2;
                gameState.team2.isBatting = true;
                gameState.lastEvent = "INNINGS BREAK";
                gameState.commentary.unshift({ over: "-", text: "<strong>INNINGS BREAK.</strong> Target set by CSK." });
                gameState.recentBalls = [];
            }
            return;
        }

        // Simulate a ball delivery
        let result = getRandomEvent();
        
        // Update Over
        battingTeam.overs = addBallToOvers(battingTeam.overs);

        let eventText = "";
        let commentaryText = "";

        if (result === 'W') {
            battingTeam.wickets++;
            eventText = "WICKET";
            commentaryText = `Bowler to Batsman, <strong>OUT!</strong> Caught in the deep! Massive wicket.`;
        } else {
            battingTeam.runs += result;
            if (result === 4) { eventText = "FOUR"; commentaryText = `Bowler to Batsman, <strong>FOUR!</strong> Beautiful boundary.`; }
            else if (result === 6) { eventText = "SIX"; commentaryText = `Bowler to Batsman, <strong>SIX!</strong> Out of the park!`; }
            else if (result === 0) { eventText = "DOT"; commentaryText = `Bowler to Batsman, no run, well bowled.`; }
            else { eventText = `${result} Runs`; commentaryText = `Bowler to Batsman, ${result} run(s).`; }
        }

        gameState.lastEvent = eventText;
        
        // Update recent balls
        gameState.recentBalls.push(result);
        if (gameState.recentBalls.length > 6) {
            gameState.recentBalls.shift();
        }

        // Add to commentary
        gameState.commentary.unshift({
            over: battingTeam.overs,
            text: commentaryText
        });

        // Keep commentary log manageable max 50
        if(gameState.commentary.length > 50) gameState.commentary.pop();

        // Project score logic for innings 1
        if (gameState.currentInnings === 1) {
            let ballsLeft = 120 - (Math.floor(battingTeam.overs) * 6 + Math.round((battingTeam.overs % 1) * 10));
            let currentRR = battingTeam.runs / (Math.floor(battingTeam.overs) + Math.round((battingTeam.overs % 1) * 10)/6);
            gameState.projectedScore = Math.floor(battingTeam.runs + (currentRR * (ballsLeft/6)));
        }
    }

    // Tick the engine every 4 seconds to simulate real match timeline
    setInterval(tickMatch, 4000);

    // Provide an API access point
    window.LiveMatchAPI = {
        fetchState: function() {
            // Clone the state so we don't return references
            return JSON.parse(JSON.stringify(gameState));
        }
    };

})();
