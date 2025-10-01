import React, {useState, useEffect, useRef} from "react";

// Single-file React + Tailwind page about User-Level Thread Library
// Default export is a component that can be dropped into a React app.

export default function UserLevelThreadSite() {
  const [log, setLog] = useState([]);
  const [running, setRunning] = useState(false);
  const tasksRef = useRef([]);
  const tickRef = useRef(0);

  // Simple cooperative user-level thread simulation using generator functions
  function createTask(name, steps, stepDelay) {
    function* gen() {
      for (let i = 1; i <= steps; i++) {
        yield `${name} step ${i}`;
      }
      return `${name} done`;
    }
    return {name, gen: gen(), stepDelay, lastTick: 0};
  }

  // initialize demo tasks
  useEffect(() => {
    tasksRef.current = [
      createTask("Task A", 5, 1),
      createTask("Task B", 4, 2),
      createTask("Task C", 6, 1)
    ];
    setLog(["Ready — start the cooperative scheduler to simulate threads."]);
  }, []);

  // Cooperative round-robin scheduler
  useEffect(() => {
    if (!running) return;
    let raf = null;
    let last = performance.now();

    function step(now) {
      const dt = now - last;
      last = now;
      tickRef.current += 1;

      // run one quantum per animation step (fast demo)
      const tasks = tasksRef.current;
      for (let i = 0; i < tasks.length; i++) {
        const t = tasks.shift();
        const res = t.gen.next();
        if (!res.done) {
          setLog(l => [...l.slice(-8), `${t.name}: ${res.value}`]);
          tasks.push(t); // put back in queue
          break; // one quantum per frame to show round-robin
        } else {
          setLog(l => [...l.slice(-8), `${t.name}: ${res.value}`]);
          // don't push back; task complete
        }
      }

      if (tasks.length === 0) {
        setRunning(false);
        setLog(l => [...l, 'All tasks complete — scheduler stopped.']);
        cancelAnimationFrame(raf);
        return;
      }
      raf = requestAnimationFrame(step);
    }

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  function startDemo() {
    // reinitialize tasks
    tasksRef.current = [
      createTask("Task A", 5, 1),
      createTask("Task B", 4, 2),
      createTask("Task C", 6, 1)
    ];
    setLog(["Scheduler started (cooperative round-robin)."]);
    setRunning(true);
  }

  function stopDemo() {
    setRunning(false);
    setLog(l => [...l, 'Scheduler paused.']);
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 font-sans text-slate-800">
      <header className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-extrabold">User-Level Thread Library</h1>
          <div className="text-sm text-slate-600">Interactive educational demo</div>
        </div>
        <p className="mt-2 text-slate-600">A compact, single-page site explaining how user-level thread libraries work with a simulator.</p>
      </header>

      <main className="max-w-4xl mx-auto mt-8 grid gap-6 md:grid-cols-2">
        <section className="bg-white p-6 rounded-2xl shadow-sm">
          <h2 className="text-xl font-semibold">What is it?</h2>
          <p className="mt-2 text-slate-700 leading-relaxed">A <strong>User-Level Thread Library</strong> implements threads entirely in user space. The kernel is unaware of these threads — the library handles creation, scheduling, synchronization, and context switching without kernel support.</p>

          <h3 className="mt-4 font-semibold">Key benefits</h3>
          <ul className="mt-2 ml-4 list-disc text-slate-700">
            <li>Low-overhead context switches (no kernel transition).</li>
            <li>High portability across operating systems.</li>
            <li>Efficient for many lightweight tasks.</li>
          </ul>

          <h3 className="mt-4 font-semibold">Main limitations</h3>
          <ul className="mt-2 ml-4 list-disc text-slate-700">
            <li>Blocking system calls block the whole process.</li>
            <li>Cannot take advantage of multiple CPUs unless paired with kernel threads.</li>
          </ul>
        </section>

        <section className="bg-white p-6 rounded-2xl shadow-sm">
          <h2 className="text-xl font-semibold">How it works (high-level)</h2>
          <ol className="mt-2 list-decimal ml-4 text-slate-700">
            <li><strong>Thread creation:</strong> Library allocates stacks and stores registers/PC in a thread control block.</li>
            <li><strong>Scheduler:</strong> Picks the next runnable thread (round-robin, priority).</li>
            <li><strong>Context switch:</strong> Save current registers and stack pointer into the thread's TCB; load next thread's context.</li>
            <li><strong>Synchronization:</strong> User-space mutexes, semaphores; implemented without kernel traps.</li>
            <li><strong>I/O handling:</strong> Must use non-blocking I/O or an event loop to avoid blocking all threads.</li>
          </ol>

          <h3 className="mt-4 font-semibold">Typical API</h3>
          <pre className="mt-2 bg-slate-100 p-3 rounded font-mono text-sm">{`thread_create(fn, arg)
thread_yield()
thread_join(tid)
mutex_init()/lock()/unlock()`}</pre>
        </section>

        <section className="bg-white p-6 rounded-2xl shadow-sm md:col-span-2">
          <h2 className="text-xl font-semibold">Interactive Scheduler Demo</h2>
          <p className="mt-2 text-slate-700">This demo simulates cooperative user-level threads using JavaScript generator functions. Press <em>Start</em> to run a round-robin scheduler that runs one "quantum" per animation frame.</p>

          <div className="mt-4 flex gap-3">
            <button className="px-4 py-2 rounded-lg shadow-sm bg-slate-900 text-white" onClick={startDemo} disabled={running}>Start</button>
            <button className="px-4 py-2 rounded-lg shadow-sm bg-white border" onClick={stopDemo} disabled={!running}>Stop</button>
            <div className="ml-auto text-sm text-slate-500">Queue length: <strong>{tasksRef.current.length}</strong></div>
          </div>

          <div className="mt-4 grid md:grid-cols-3 gap-3">
            <div className="p-3 rounded bg-slate-50 border">
              <h4 className="font-semibold text-sm">Scheduler</h4>
              <p className="text-xs text-slate-500 mt-1">Round-robin — one quantum per frame</p>
              <div className="mt-3 text-xs text-slate-700 min-h-[6rem]">
                {tasksRef.current.length === 0 ? <em>No tasks</em> : (
                  <ol className="list-decimal ml-4">
                    {tasksRef.current.map((t, i) => <li key={i}>{t.name}</li>)}
                  </ol>
                )}
              </div>
            </div>

            <div className="p-3 rounded bg-slate-50 border">
              <h4 className="font-semibold text-sm">Logs</h4>
              <div className="mt-2 text-xs text-slate-700 min-h-[6rem] overflow-auto">
                {log.map((l, i) => <div key={i} className="py-0.5">{l}</div>)}
              </div>
            </div>

            <div className="p-3 rounded bg-slate-50 border">
              <h4 className="font-semibold text-sm">Notes</h4>
              <ul className="mt-2 text-xs text-slate-700 list-disc ml-4">
                <li>Simulates cooperative threads (explicit yield).</li>
                <li>Illustrates how scheduler cycles through runnable threads.</li>
                <li>Not a replacement for true kernel threads or concurrency across CPUs.</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="bg-white p-6 rounded-2xl shadow-sm md:col-span-2">
          <h2 className="text-xl font-semibold">Minimal Implementation (concept)</h2>
          <p className="mt-2 text-slate-700">Pseudo-steps for a tiny user-level threading library in C-like pseudocode:</p>
          <pre className="mt-3 bg-slate-100 p-3 rounded font-mono text-sm">{`struct thread {
  void *stack_ptr;
  context_t ctx; // registers, pc
  int state; // RUNNABLE, BLOCKED, FINISHED
};

thread_create(fn) -> allocate stack, init ctx to start at fn

scheduler_loop() {
  while (true) {
    t = pick_runnable_thread();
    context_switch(current, t);
  }
}`}</pre>

          <h3 className="mt-3 font-semibold">Practical tips</h3>
          <ul className="mt-2 ml-4 list-disc text-slate-700">
            <li>Use non-blocking I/O or integrate with an event loop (epoll/select) to prevent whole-process blocking.</li>
            <li>For multi-core exploitation, use an M:N model (user threads multiplexed on kernel threads).</li>
            <li>Carefully design stack sizes and detection of stack overflow.</li>
          </ul>
        </section>

        <section className="md:col-span-2 text-sm text-slate-600"> 
          <h4 className="font-semibold">Further reading / next steps</h4>
          <p className="mt-2">If you want, I can:</p>
          <ul className="mt-2 list-disc ml-4">
            <li>Generate a printable PDF of this page.</li>
            <li>Provide a full C implementation (with setjmp/longjmp or ucontext) in 60–120 lines.</li>
            <li>Create lecture slides or assignment problems based on this content.</li>
          </ul>
        </section>

      </main>

      <footer className="max-w-4xl mx-auto mt-10 text-center text-xs text-slate-400">
        Built for teaching — interactive demo simulates cooperative ULTs.
      </footer>
    </div>
  );
}
