# 009 bounded transport design — fixed before implementation

Status: PLANNED. No bounded fork or new wire implemented at this commit.

The immutable source is tunnel-mvp 405d6e542a67555f04196eacc0b1cab51480a813,
remotedialer v0.6.2-0.20261014155149-1e594259f9fc. Original 23-file receipt
remains contracts/advanced/remotedialer-provenance.json; do not regenerate it
to hide changes. LICENSE/README/go.mod/go.sum/original PATCHES remain intact.

## Finite patch surface and hashes

| Planned original file | Source before SHA256 | Planned change |
| --- | --- | --- |
| readbuffer.go | `f946895a62f3b710d82346800e78ad52c13d6e473bffbc1665fdd6e67bfc2b91` | Fixed 128KiB ring, nonblocking offer, locked deadlines, abort vs graceful EOF |
| wsconn.go | `e569fbc02dbc30e5bac4322be1538b5e2f5651f4179e0daed2c2e8919f7ab29f` | One bounded writer, read/frame bounds, coalesced Pong, async controls, abort/join |
| connection.go | `feab2907080f86ea195a5b57ad70790316392663dc3efece0ddb5cf143c9c338` | Per-stream write serialization/credit/close, chunked writes, no per-write goroutine |
| message.go | `6cca89ba8fd4c31a14dcd065e5bdc18619ff56b556aed82b34e758ecd5b64a84` | Bounded control decode and frame encode, explicit WindowAck type |
| session.go | `d708be78490e4474e476d6bbd9b12ec2c6622d08bbe5e02f944d7b32cd7a0128` | 8-stream atomic admission, direct context dial, finite queue/close lifecycle |
| session_serve.go | `ce547ab5bb9e2bf7775d27838546493fe845de72dc7bd8f342f0139e97ee43b4` | Reader only parses/enqueues, rejects peer/unknown controls, window dispatch |
| session_sync.go | `bafcd48922ba9b35f38e05507497b4ad459aa78980ff40dbc0795b5be3ba18a0` | At most 8 sorted positive IDs / 64 bytes before allocation |
| server.go | `08dc609730c51bf1b1afd70deefe9695d24d3df2e545a729a59191643588ca05` | Mandatory fixed-version request and upgrade response handshake |
| wsconn_patch_test.go | `f80c1bf5fd1b9759ad87a59f55e40f55bdb802cf55a41a8e274f51df03c7f518` | Add cleanup for newly owned writer only; preserve loops/assertions/32MiB deadline test |

New private files are starter_limits.go, window.go and starter_bounds_test.go,
plus PATCHES-starter.md and a separate finite before/after patch receipt.
After hashes are PENDING actual implementation, never invented here. Root edge
connect helper/fixture negotiate the fixed version and add old/new rejection
tests. No dependency/version/license edits and no generic protocol framework.

## Frozen memory and work bounds

Keep the original 1MiB aggregate per stream, 8 streams per edge, 16 globally,
32MiB body, 2 edges, RSS incremental256MiB steady/512MiB peak and p95 added
latency100ms budgets. Do not raise after failure. Each direction has a fixed
128KiB receive ring. Data frames <=16KiB plus <=40 header bytes; connect <=266,
errors <=256, sync <=64, WindowAck exactly8 bytes; other control <=512.

| Aggregate reservation per bidirectional stream | KiB |
| --- | --- |
| Two receive rings | 256 |
| Frame decoder/staging scratch | 64 |
| Two bounded pending outbound frames and source staging | 128 |
| HTTP/TCP/WS copy and TLS adapters | 256 |
| Shared control queue loan and control metadata | 64 |
| Subtotal | 768 |
| Remaining hard-budget headroom | 256 |

A per-stream write mutex admits one pending DATA frame per endpoint. Each WS
has a fixed 32-job queue; at most 8 data/connect jobs belong to admitted streams,
coalesced WindowAck/Pong control and bounded error/sync jobs occupy the rest.
Canceled queued jobs release payload references; overflow aborts the session,
never grows a queue or spawns a writer per call. Credit bookkeeping is scalar.
Transport library work is <=64 goroutines per WS endpoint including bounded
timer callbacks/callers/pipe workers; four endpoints <=256, with <=128 additional
runtime/request/lease/adapter workers globally (384 owned tunnel workers).
These are pre-measurement limits. Deadline/control queue tasks do not create
unbounded goroutines. All workers/frames must drain within10s.

## Explicit wire compatibility

Transport profile is starter-tunnel/1: required X-Starter-Tunnel-Protocol: 1
in both request and upgrade response. Missing/old/future versions reject before
a machine tunnel starts; old source agents are not silently accepted. Both
distributed binaries include the same protocol constants and commit.

Keep the upstream binary varint framing and Data/Connect/Error/Sync meanings.
Add one private WindowAck type containing a fixed8-byte cumulative consumed-byte
counter. Each stream begins with128KiB credit; sender DATA reservation cannot
exceed acknowledged bytes+window. Receiver grants only bytes actually read.
Validate monotonic ack<=sent, coalesce current ack per stream, and wake only
that stream. This avoids relying on delayed Pause to prevent ring overflow
during a large valid upload. Unused peer AddClient/RemoveClient and legacy
Pause/Resume/unknown controls reject under this fixed profile. No HA support.

## Reader, writer, cancellation and errors

Reader never performs synchronous network writes and never waits for a slow
application to drain. It reads a bounded complete frame, offers only if space
exists, or closes the affected stream/session explicitly on violation. No
LimitReader truncation may become a successful application response. Malformed
or oversized controls and unsupported capabilities close the session.

One writer owns Gorilla write deadlines and its existing writer mutex. Socket
writes/queue admission have a5s absolute deadline; an expired queued job never
writes later. Control enqueue is nonblocking; overflow/timeouts cancel and
close the affected session. Pong and cumulative credit updates coalesce.
An incomplete logical frame has a5s watchdog (not an idle timeout); generation
checks prevent a stale watchdog from closing a newer frame. Frame/queue limits
apply before whole-body allocation. Canceling an active write aborts its WS;
canceling a queued write clears it. No new arbitrary anonymous routes/hooks.

Local cancellation discards buffered bytes and wakes readers/window writers.
A peer graceful EOF drains prior valid DATA before EOF so legitimate uploads
are not truncated. Close aborts raw WS, wakes queues, closes stream pipes and
joins its writer; module postcommit cancellation remains generation/version
scoped. Existing business API30s deadlines stay intact.

## Required actual verification

- Preserve the original1000 heartbeat/data race and32MiB timed socket write
  test semantics (cleanup additions only), plus race/vet in the nested module.
- Real WS fragmented/oversized DATA, huge sync/addclient and malformed control,
  queue overflow, window overgrant/replay, fixed ring/capacity rejection.
- Real slow consumer then release, independent second-stream progress while
  first is blocked, cancel/deadline/Close wakes every waiter and joins workers.
- Real streamed32MiB legal upload with exact bytes/hash (no32MiB transport
  prebuffer), TLS/WSS version handshake refusal, HTTP/WS/SSE regressions.
- Original frozen2-edge capacity/RSS/latency and <=10s revocation tests remain
  final integration requirements; unit/race tests cannot substitute for them.

If this needs replacement framing/multiplexer, generic configuration or wider
transport rewrites, STOP that expansion, report evidence/alternatives and
continue independent service/UI work. Do not silently widen this fork.

## Narrow cancellation addition before implementation

Source inspection of client_dialer.go shows both pipe copies can be blocked on
real target IO while virtual buffer/window closure alone does not close that
socket. Add one context.AfterFunc per admitted stream bound to connection.ctx
(NOT the already-canceled connect timeout context) to close its own approved
net.Conn. Stop/join that bounded callback on exit. client_dialer.go source before
SHA256 `fd288dc57aa69cdcac55c240cb7f0f4b04c0156b612d57c5f9b44d00980dcf76`; after remains pending. This adds no mux/framing/API,
remote target selection or extra unbounded goroutine. The64-per-endpoint budget
includes at most8 such close callbacks; pipe callers overlap those already counted.
Test an actual target which neither reads nor responds, then cancellation must
release both copies and the socket.

Owned tunnel TCP socket buffers request8KiB each direction (Linux accounts twice
that); unwrap only known net.Conn wrappers, fail closed if ownership/type cannot
be established. The reserved256KiB headroom includes owned kernel socket buffer
charges; external browser/application heaps are not claimed as module memory.
No sysctl or unrelated business API socket changes. Gateway-owned sockets use
the same constraint at later trusted host dispatch integration.

Implementation also adds a Linux-only actual getsockopt test; it is a new patch
file (no original before hash), not a claim for untested operating systems.
Original raw32MiB socket writer workload is retained without an oversize
short-circuit; an additional legal-frame blocked-socket deadline/cancel test
proves timeout and a distinct queue test proves no late write. The new target
closer callback uses a completion channel: stop=false waits for completion,
without waiting from that callback itself. All tests remain pending at this
implementation checkpoint.

## Measured socket allocation correction before changing the socket code

Source6784afa3 nested race ran90.16s and failed only the legal32MiB upload
80s timeout. The other20 test/subcases passed, including scoped target cancel,
repeated Close, the unrelated live SSE stream and owned callback/pipe completion.
A private direct TLS/TCP1MiB experiment bypassed the entire mux/credit layer:
8KiB requested each direction hit12s deadline after983040 received bytes;
16KiB took4156ms;32KiB took1–2ms. Keeping send8KiB and receive32KiB took42ms.
Experiment source hashes/results remain private structured proofs in task state;
this is diagnosis, not product acceptance. The small Linux receive window cannot
sustain TLS records without repeated TCP window stalls. Do not change the80s
upload test,1MiB stream, total memory/latency thresholds or any sysctl.

Select asymmetric owned socket request receive32KiB/send8KiB; Linux actual
getsockopt must be64KiB/16KiB. A stream owns one frontend and one target TCP
socket:160KiB accounted kernel buffers. Its worst shared WSS loan at one active
stream on an edge is two endpoints: another160KiB. Reallocate64KiB of the
previous256KiB HTTP/TCP/WS/TLS adapter reservation into kernel accounting:
256KiB rings +64KiB decoder +128KiB staging +192KiB HTTP/TLS heap +64KiB
controls +320KiB actual kernel reservations =1024KiB. No stream budget grows.
Idle WSS endpoints cost at most320KiB globally for two edges even with zero
active streams; that fixed module cost remains inside the frozen global memory
budget and is reported separately, never multiplied into unbounded streams.
Linux-only getsockopt test must assert the new actual values; other OS buffer
accounting remains unverified. Full runtime resource measurement is still pending.

## Scoped cancellation and joined session workers (before correction)

Parent confirmed the necessary correction after real gateway Source48f3e0b2.
States become queued -> claimed (writer queue/encoding/mutex, no frame API call)
-> socket-writing (handed to Gorilla, framing must remain intact) -> finished;
queued/claimed may instead become canceled. A stream cancellation before writing
must clear references/skip, never abort the shared WS. Once writing begins, normal
stream cancellation may let that bounded frame complete within its existing5s
socket deadline; it cannot interrupt the frame and pretend the WS is reusable.
Use the minimum parent/explicit/5s deadline on the writer-owned socket deadline.
A failed/partial frame closes the session. Queue overflow, unsupported/malformed
protocol, session cancellation and failed asynchronous control delivery remain
explicit session-level failures. No protocol/credit version or limit changes.

Canceled stream windows become terminal, wake all waiters and discard unused
credit. Cumulative ACKs represent actual consumed bytes, never invented refunds;
closed streams ignore late ACKs and their IDs are never reused. Sent/reserved
credit accounting is not application delivery proof. A sibling receives its own
independent initial window. Tests must cover the claimed-before-socket barrier,
no late writes, sibling progress, deadlines and cumulative counters under race.

Session.Close must join ALL admitted clientDial workers, including already-removed
stream map entries: add a bounded WaitGroup under the same admission lock which
prevents adds after closed, and complete it only after target socket callbacks,
pipe copies and connection cleanup. clientDial uses conn.ctx for its dial timeout;
Session cancellation must unblock a currently pending dial. clientDial calls only
connection.Close, never Session.Close, avoiding self-join. A held callback on a
real target socket must keep Session.Close waiting until released; test EOF,
multiple concurrent Close and pending dial cancellation. The existing64-worker
per-endpoint and1MiB/5s/10s budgets stay unchanged. Update only listed source
files in the separate before/after receipt; original23 receipt remains immutable.

## 614 cold protocol rejection: bounded caller-order reproduction, not a root claim

New fixed614 cold case failed with cleanup success, runb09747dc-25b2-46cb-89a5-a0a3480ec5c8/Buildaec97120-8ba4-49c0-a3e1-5e541f2f97af. Actual32MiB upload returned200/33554432, A callback completed, B static bootstrap received proxy_connection_closed503. B generation2 disconnected with finite code protocol at03:02:50.465Z, then reconnected the same generation after about1s. Controller parent_cancelled is a consequence marker, not proved initiating cause. Keep old245 disconnect and independent backend unit failure separate. No product deadline, retry or expectation change.

Ranked falsifiable predictions before the next experiment:
1. Concurrent legal server Dial callers allocate IDs before independently submitting CONNECT. If enqueue order can reverse, an actual WSS barrier placed after the first caller allocates and before it submits will let the second caller reach the peer first; the peer's existing monotonic remote-ID guard then returns protocol on the delayed first caller. The experiment must call real concurrent Dial paths and observe actual CONNECT frame order plus target traffic, never just manufacture malformed IDs.
2. Empty DATA rejection: if a legal stream emits an empty DATA frame, bounded observed payload length/type will identify it; the real-caller CONNECT experiment will not reproduce the protocol rejection. Normal zero-length net.Conn.Write emits no DATA in current code, so this is lower ranked.
3. Another control/header decode violation: if1/2 fail, finite decoder subcategories should distinguish unexpected kind/ID/payload shape without payload/address/error logging. Do not assert these categories were captured by the old broad protocol marker.

First add a test-only wrapper around the real WSS writer. Start a real target and an already useful sibling; pause the first of two real concurrent Dial callers immediately before its CONNECT submission, allow the other caller to progress, then release the barrier within the existing deadlines. Record a bounded sequence of numeric connection IDs; assert both new streams and the pre-existing sibling deliver exact known bytes and join on cancellation. An old-source failure must be retained before applying any product repair. No new production hook, goroutine queue, reconnect retry or budget change. Run only after the frozen614 full13 ends, serially; no extra load during capacity.

Potential repair, only after that red capability is executed: serialize the CONNECT allocation/admission/submission sequence at the sender using one finite cancellation-aware session gate. Keep strict receiver monotonic/replay/duplicate rejection, protocol1 framing,8streams/16active+16waiting,1MiB,32writer jobs and5s writer deadlines. Reader loop never waits on this gate or performs network writes. Gate waiters are already bounded callers, no spawned worker; session/root or caller cancellation wakes without allocating or sending, Close does not acquire the gate. Verify canceled waiting caller cannot send late, another stream still progresses, sender order is strict and real malicious duplicate/replay stays rejected. Do not replace the transport or relax receiver validation to hide a legal sender race.

Before experiment/repair overlay hashes at614: session.go2a3c0c97c3dd9d11b319902cafd683e734db3eddd280f7340c2fcffa947eff2e; starter_bounds_test.go0eb3c004aec9d1d65d4a12f7da7ade71521e803e6fc1baf91dfc4e1ea52d6248. Other files remain unchanged unless a distinct observed category requires separate design. Source23-file receipt stays immutable; refresh only explicit Starter overlay afterSHA for every changed file and keep original beforeSHA. No claim of reproducing this cold failure, old245 or CI backend until actual experiment and new original case evidence.
