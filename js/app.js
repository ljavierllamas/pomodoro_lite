
    /* =========================================================
       POMODORO
    ========================================================= */

    let config = {
        workTime: 25,
        shortBreak: 5,
        longBreak: 15,
        cycles: 4,
        sound: true,
        notifications: false,
        autoStart: false
    };

    let state = {
        mode: 'work',
        running: false,
        cycle: 1,
        timeLeft: 1500,
        totalTime: 1500
    };

    /* =========================================================
       ELEMENTOS
    ========================================================= */

    const timerDisplay  = document.getElementById('pmTimerDisplay');
    const progressBar   = document.getElementById('pmProgressBar');
    const cycleDisplay  = document.getElementById('pmCycleDisplay');
    const modeBadge     = document.getElementById('pmModeBadge');
    const timerHeader   = document.getElementById('pmTimerHeader');

    const alarmAudio    = document.getElementById('pmAlarmAudio');

    /* =========================================================
       CONFIG
    ========================================================= */

    function loadConfig(){

        const saved = localStorage.getItem('pomodoroConfig');

        if(saved){

            config = JSON.parse(saved);

            $('#pmWorkTime').val(config.workTime);
            $('#pmShortBreak').val(config.shortBreak);
            $('#pmLongBreak').val(config.longBreak);
            $('#pmCycles').val(config.cycles);

            $('#pmSoundEnabled')
                .prop('checked', config.sound);

            $('#pmNotificationsEnabled')
                .prop('checked', !!config.notifications);

            $('#pmAutoStart')
                .prop('checked', config.autoStart);

        }

    }

    function saveConfig(){

        config.workTime  = parseInt($('#pmWorkTime').val());
        config.shortBreak = parseInt($('#pmShortBreak').val());
        config.longBreak = parseInt($('#pmLongBreak').val());
        config.cycles    = parseInt($('#pmCycles').val());

        config.sound =
            $('#pmSoundEnabled').is(':checked');

        config.notifications =
            $('#pmNotificationsEnabled').is(':checked');

        config.autoStart =
            $('#pmAutoStart').is(':checked');

        localStorage.setItem(
            'pomodoroConfig',
            JSON.stringify(config)
        );

        // Si el usuario habilita notificaciones, pedimos permiso.
        // Si el permiso es denegado, desactivamos la opción automáticamente.
        if(config.notifications){
            ensureNotificationPermission()
                .then((granted) => {
                    if(!granted){
                        config.notifications = false;
                        $('#pmNotificationsEnabled').prop('checked', false);
                        localStorage.setItem(
                            'pomodoroConfig',
                            JSON.stringify(config)
                        );
                    }
                })
                .catch(() => {
                    // En caso de error, no bloqueamos la app.
                });
        }

        resetTimer();

    }

    /* =========================================================
       STATE
    ========================================================= */

    function saveState(){

        const stateToSave = {
            mode: state.mode,
            running: state.running,
            cycle: state.cycle,
            timeLeft: state.timeLeft,
            totalTime: state.totalTime,
            startedAt: Date.now()
        };

        localStorage.setItem(
            'pomodoroState',
            JSON.stringify(stateToSave)
        );

    }

    function loadState(){

        const saved =
            localStorage.getItem('pomodoroState');

        if(!saved){

            resetTimer();
            return;

        }

        const parsed = JSON.parse(saved);

        state.mode      = parsed.mode;
        state.running   = parsed.running;
        state.cycle     = parsed.cycle;
        state.totalTime = parsed.totalTime;

        let remaining = parsed.timeLeft;

        if(parsed.running){

            const now = Date.now();

            const elapsed = Math.floor(
                (now - parsed.startedAt) / 1000
            );

            remaining -= elapsed;

        }

        if(remaining <= 0){

            nextMode({ notify: false, playAudio: false });
            return;

        }

        state.timeLeft = remaining;

        if(state.mode === 'work'){

            setWorkMode();

        }else{

            setBreakMode();

        }

        updateDisplay();

    }

    /* =========================================================
       DISPLAY
    ========================================================= */

    function updateDisplay(){

        let minutes =
            Math.floor(state.timeLeft / 60);

        let seconds =
            state.timeLeft % 60;

        timerDisplay.innerText =
            `${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;

        cycleDisplay.innerText = state.cycle;

        let progress =
            ((state.totalTime - state.timeLeft)
            / state.totalTime) * 100;

        progressBar.style.width =
            progress + '%';

        document.title =
            `${timerDisplay.innerText} - Pomodoro`;

    }

    /* =========================================================
       TIMER
    ========================================================= */

    function startTimer(){

        state.running = true;

        saveState();

    }

    function pauseTimer(){

        state.running = false;

        saveState();

    }

    function resetTimer(){

        state.running = false;

        state.mode = 'work';

        state.timeLeft =
            config.workTime * 60;

        state.totalTime =
            config.workTime * 60;

        state.cycle = 1;

        setWorkMode();

        updateDisplay();

        saveState();

    }

    function nextMode({ notify = true, playAudio = true } = {}){

        if(playAudio){
            playSound();
        }

        if(state.mode === 'work'){

            saveStats();

            if(state.cycle >= config.cycles){

                state.mode = 'longBreak';

                state.timeLeft =
                    config.longBreak * 60;

                state.totalTime =
                    config.longBreak * 60;

            }else{

                state.mode = 'shortBreak';

                state.timeLeft =
                    config.shortBreak * 60;

                state.totalTime =
                    config.shortBreak * 60;

            }

            setBreakMode();

        }else{

            if(state.mode === 'shortBreak'){

                state.cycle++;

            }

            state.mode = 'work';

            state.timeLeft =
                config.workTime * 60;

            state.totalTime =
                config.workTime * 60;

            setWorkMode();

        }

        if(notify){
            notifyModeChange();
        }

        updateDisplay();

        saveState();

        if(!config.autoStart){

            state.running = false;

        }

    }

    /* =========================================================
       MODOS
    ========================================================= */

    function setWorkMode(){

        modeBadge.innerText = 'Enfoque';

        timerHeader.classList.remove(
            'pm-break-mode'
        );

        timerHeader.classList.add(
            'pm-work-mode'
        );

        progressBar.classList.remove(
            'bg-success'
        );

        progressBar.classList.add(
            'bg-danger'
        );

    }

    function setBreakMode(){

        modeBadge.innerText = 'Descanso';

        timerHeader.classList.remove(
            'pm-work-mode'
        );

        timerHeader.classList.add(
            'pm-break-mode'
        );

        progressBar.classList.remove(
            'bg-danger'
        );

        progressBar.classList.add(
            'bg-success'
        );

    }

    /* =========================================================
       AUDIO
    ========================================================= */

    function playSound(){

        if(config.sound){

            alarmAudio.play();

        }

    }

    /* =========================================================
       NOTIFICACIONES (BROWSER)
    ========================================================= */

    function notificationsSupported(){
        return typeof window !== 'undefined'
            && 'Notification' in window;
    }

    async function ensureNotificationPermission(){

        if(!notificationsSupported()){
            return false;
        }

        if(Notification.permission === 'granted'){
            return true;
        }

        if(Notification.permission === 'denied'){
            return false;
        }

        const permission = await Notification.requestPermission();

        return permission === 'granted';

    }

    function notifyModeChange(){

        if(!config.notifications){
            return;
        }

        if(!notificationsSupported()){
            return;
        }

        if(Notification.permission !== 'granted'){
            return;
        }

        let body = '';

        if(state.mode === 'work'){
            body = 'Es hora de enfocarte. ¡Comienza un nuevo Pomodoro!';
        }else if(state.mode === 'shortBreak'){
            body = 'Toma un descanso corto.';
        }else if(state.mode === 'longBreak'){
            body = 'Toma un descanso largo.';
        }else{
            body = 'Cambio de modo en Pomodoro.';
        }

        try{
            new Notification('Pomodoro', {
                body,
                tag: 'pomodoro-mode'
            });
        }catch(e){
            // Silencioso: algunos navegadores pueden fallar si no hay gesto del usuario.
        }

    }

    /* =========================================================
       STATS
    ========================================================= */

    function saveStats(){

        let stats = JSON.parse(
            localStorage.getItem('pomodoroStats')
        ) || {
            today:0,
            week:0
        };

        stats.today++;
        stats.week++;

        localStorage.setItem(
            'pomodoroStats',
            JSON.stringify(stats)
        );

        loadStats();

    }

    function loadStats(){

        let stats = JSON.parse(
            localStorage.getItem('pomodoroStats')
        ) || {
            today:0,
            week:0
        };

        $('#pmTodayCount').text(stats.today);

        $('#pmWeekCount').text(stats.week);

    }

    /* =========================================================
       LOOP
    ========================================================= */

    setInterval(() => {

        if(state.running){

            state.timeLeft--;

            updateDisplay();

            saveState();

            if(state.timeLeft <= 0){

                nextMode();

            }

        }

    }, 1000);

    /* =========================================================
       EVENTS
    ========================================================= */

    $('#pmStartBtn').click(startTimer);

    $('#pmPauseBtn').click(pauseTimer);

    $('#pmResetBtn').click(resetTimer);

    $('#pmSaveSettings').click(saveConfig);

    /* =========================================================
       INIT
    ========================================================= */

    loadConfig();

    loadStats();

    loadState();
