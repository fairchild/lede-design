// The one command an agent may run: node tool.mjs <port> <tool> [args...]. It forwards the call to the harness, which
// holds the browser, and prints what the harness answers.
const [port, tool, ...args] = process.argv.slice(2);
const response = await fetch(`http://127.0.0.1:${port}`, {
  method: 'POST',
  headers: { authorization: `Bearer ${process.env.SCREEN_BENCH_TOKEN}` },
  body: JSON.stringify({ tool, args }),
});
console.log(await response.text());
