// app.js
// Handles UI rendering and polling the "Live Engine"

document.addEventListener('DOMContentLoaded', () => {
    
    // UI Elements
    const elements = {
        team1Runs: document.getElementById('team1-runs'),
        team1Wick: document.getElementById('team1-wickets'),
        team1Overs: document.getElementById('team1-overs'),
        
        team2Runs: document.getElementById('team2-runs'),
        team2Wick: document.getElementById('team2-wickets'),
        team2Overs: document.getElementById('team2-overs'),
        team2Target: document.getElementById('team2-target'),
        
        currRR: document.getElementById('current-rr'),
        lastEvent: document.getElementById('last-event'),
        projScore: document.getElementById('projected-score'),
        
        recentBalls: document.getElementById('recent-balls'),
        standingsTable: document.getElementById('points-table-body'),
        commentary: document.getElementById('commentary-list')
    };

    // Helper functions
    function safeUpdate(element, newValue, formatDecimal = false) {
        if(!element) return;
        const formattedStr = formatDecimal ? parseFloat(newValue).toFixed(2) : newValue.toString();
        if (element.innerText !== formattedStr) {
            element.innerText = formattedStr;
            
            // Add flash animation by re-triggering class
            element.classList.remove('value-updated');
            void element.offsetWidth; // trigger reflow
            element.classList.add('value-updated');
        }
    }

    function calculateRR(runs, oversStr) {
        if(runs === 0 || parseFloat(oversStr) === 0) return 0.00;
        const overs = parseFloat(oversStr);
        const completed = Math.floor(overs);
        const balls = Math.round((overs - completed) * 10);
        const totalOversDec = completed + (balls/6);
        if(totalOversDec === 0) return 0;
        return (runs / totalOversDec);
    }

    function renderRecentBalls(ballsArray) {
        elements.recentBalls.innerHTML = '';
        ballsArray.forEach(ball => {
            const span = document.createElement('span');
            span.className = `ball runs-${ball}`;
            span.innerText = ball;
            elements.recentBalls.appendChild(span);
        });
    }

    function renderStandings(standings) {
        if (elements.standingsTable.children.length === 0) {
            standings.forEach(team => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${team.team}</strong></td>
                    <td>${team.matches}</td>
                    <td><strong>${team.pts}</strong></td>
                    <td>${team.nrr}</td>
                `;
                elements.standingsTable.appendChild(tr);
            });
        }
    }

    function renderCommentary(commentaryItems) {
        // Simple way: detect if new over is added and refresh list
        const currentFirst = elements.commentary.firstElementChild;
        const firstOver = commentaryItems.length > 0 ? commentaryItems[0].over : null;
        
        if (!currentFirst || !currentFirst.dataset.over || currentFirst.dataset.over !== firstOver.toString()) {
            elements.commentary.innerHTML = '';
            commentaryItems.forEach(item => {
                const li = document.createElement('li');
                li.className = 'log-item';
                li.dataset.over = item.over;
                li.innerHTML = `
                    <div class="log-over">${item.over}</div>
                    <div class="log-text">${item.text}</div>
                `;
                elements.commentary.appendChild(li);
            });
        }
    }

    function fetchAndUpdateUI() {
        // Query the live mock engine (simulating an HTTP fetch)
        const state = window.LiveMatchAPI.fetchState();
        
        // Update Team 1 (CSK)
        safeUpdate(elements.team1Runs, state.team1.runs);
        safeUpdate(elements.team1Wick, state.team1.wickets);
        safeUpdate(elements.team1Overs, state.team1.overs + " Overs");

        // Update Team 2 (RCB)
        safeUpdate(elements.team2Runs, state.team2.runs);
        safeUpdate(elements.team2Wick, state.team2.wickets);
        safeUpdate(elements.team2Overs, state.team2.overs + " Overs");

        if (state.currentInnings === 2) {
            elements.team2Target.innerText = "Target: " + (state.team1.runs + 1);
        }

        // Derived Stats
        let activeTeam = state.currentInnings === 1 ? state.team1 : state.team2;
        let rr = calculateRR(activeTeam.runs, activeTeam.overs);
        safeUpdate(elements.currRR, rr, true);
        
        safeUpdate(elements.lastEvent, state.lastEvent);
        
        if (state.currentInnings === 1) {
            safeUpdate(elements.projScore, state.projectedScore || Math.floor(activeTeam.runs + (rr * ((120 - (Math.floor(activeTeam.overs)*6 + Math.round((activeTeam.overs%1)*10)))/6))));
        } else {
            elements.projScore.parentElement.querySelector('.label').innerText = "Required Rate";
            let ballsLeft = 120 - (Math.floor(activeTeam.overs) * 6 + Math.round((activeTeam.overs % 1) * 10));
            let runsReq = (state.team1.runs + 1) - activeTeam.runs;
            if(ballsLeft > 0) {
                let reqRr = (runsReq / (ballsLeft/6)).toFixed(2);
                safeUpdate(elements.projScore, reqRr);
            } else {
                safeUpdate(elements.projScore, "-");
            }
        }

        // Always re-render balls safely
        renderRecentBalls(state.recentBalls);
        renderStandings(state.standings);
        renderCommentary(state.commentary);
    }

    // Initial Render
    fetchAndUpdateUI();

    // Poll every 1 second. (Engine ticks every 4 seconds, so we'll catch it easily)
    setInterval(fetchAndUpdateUI, 1000);
});
