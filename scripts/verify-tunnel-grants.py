#!/usr/bin/env python3
"""Independent real-PG grants proof; exact owned bridge resources, private raw logs."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import socket
import subprocess
import time
import uuid

ROOT = Path(__file__).resolve().parents[1]
IMAGE = 'docker.io/library/postgres@sha256:97fb53376be3e4fb1a8a61421daa69dcc3bf2fa39bda3259f5245f9a455af1a9'
TASK = os.environ.get('STARTER_PREVIEW_TASK', 'starter-tunnel-module-11my3o3u')
PURPOSE = 'tunnel-schema-grants'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', required=True)
    args = parser.parse_args()
    os.umask(0o077)
    home = Path(os.environ['STARTER_PREVIEW_HOME'])
    out = Path(args.out)
    if not home.is_absolute() or home.is_symlink() or home.stat().st_uid != os.getuid() or home.stat().st_mode & 0o077:
        raise SystemExit('private task home required')
    if not out.is_absolute() or out == home or not out.is_relative_to(home) or out.exists() or '..' in out.parts:
        raise SystemExit('new private task output required')
    parent = home
    for part in out.relative_to(home).parts[:-1]:
        parent = parent / part
        if not parent.exists():
            parent.mkdir(mode=0o700)
        if parent.is_symlink() or parent.stat().st_uid != os.getuid() or parent.stat().st_mode & 0o077:
            raise SystemExit('unsafe output ancestor')
    out.mkdir(mode=0o700)
    if not re.fullmatch('[a-zA-Z0-9][a-zA-Z0-9_-]{0,62}', TASK):
        raise SystemExit('invalid task owner')
    allocation = uuid.uuid4().hex
    network_name = 'tunnel-grants-net-' + allocation[:12]
    container_name = 'tunnel-grants-pg-' + allocation[:12]
    summary = {'classification': 'independent real PG minimum grants; not full delivery/restore',
               'task': TASK, 'purpose': PURPOSE, 'allocation': allocation, 'image': IMAGE,
               'testExit': None, 'cleanup': [], 'status': 'failed'}
    resources = {'network': None, 'container': None}
    phase = 'source'
    sequence = 0
    commands = []

    def save():
        (out / 'commands.json').write_text(json.dumps(commands, indent=2) + '\n')
        (out / 'summary.json').write_text(json.dumps(summary, indent=2) + '\n')
        (out / 'resources.json').write_text(json.dumps({'task': TASK, 'purpose': PURPOSE, 'allocation': allocation,
                                                       'networkName': network_name, 'containerName': container_name,
                                                       **resources}, indent=2) + '\n')

    def run(command, env=None, timeout=120):
        nonlocal sequence
        sequence += 1
        started = time.monotonic()
        try:
            result = subprocess.run(command, cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=timeout)
        except subprocess.TimeoutExpired:
            commands.append({'command':command, 'exit':None, 'timeout':True, 'phase':phase})
            save()
            raise
        commands.append({'command':command, 'exit':result.returncode, 'seconds':round(time.monotonic()-started, 3), 'phase':phase})
        save()
        raw = result.stdout + result.stderr
        (out / ('command-%03d.log' % sequence)).write_bytes(raw)
        if result.returncode:
            raise RuntimeError('command-exit-' + str(result.returncode))
        return result.stdout

    def inspect(kind, reference):
        command = ['docker', 'inspect' if kind == 'container' else 'network', 'inspect']
        if kind == 'container':
            command = ['docker', 'inspect']
        return json.loads(run(command + [reference]))[0]

    def check_owned(kind, reference):
        # Never serialize Config.Env from docker inspect into public output.
        value = inspect(kind, reference)
        labels = value['Config']['Labels'] if kind == 'container' else value['Labels']
        if labels.get('task') != TASK or labels.get('purpose') != PURPOSE or labels.get('starter.allocation') != allocation:
            raise RuntimeError('resource-ownership-mismatch')
        return value

    save()
    try:
        source = run(['git', 'rev-parse', 'HEAD']).decode().strip()
        if run(['git', 'status', '--porcelain']).strip():
            raise RuntimeError('source-dirty')
        summary['source'] = source
        phase = 'registry-manifest'
        digest = json.loads(run(['docker', 'buildx', 'imagetools', 'inspect', IMAGE, '--format', '{{json .Manifest.Digest}}']).decode())
        if digest != IMAGE.split('@')[1]:
            raise RuntimeError('remote-digest-mismatch')
        summary['verifiedRegistryDigest'] = digest
        phase = 'image'
        run(['docker', 'pull', IMAGE], timeout=180)
        phase = 'network'
        resources['network'] = run(['docker', 'network', 'create', '--internal', '--driver', 'bridge', '--label', 'task='+TASK,
                                    '--label', 'purpose='+PURPOSE, '--label', 'starter.allocation='+allocation, network_name]).decode().strip()
        save()
        network = check_owned('network', resources['network'])
        if not network['Internal'] or network['Driver'] != 'bridge':
            raise RuntimeError('network-policy-mismatch')
        phase = 'postgres'
        env = os.environ.copy()
        env['POSTGRES_PASSWORD'] = secrets.token_hex(32)
        command = ['docker', 'run', '-d', '--name', container_name, '--network', resources['network'],
                   '--label', 'task='+TASK, '--label', 'purpose='+PURPOSE, '--label', 'starter.allocation='+allocation,
                   '--memory=512m', '--cpus=1', '--pids-limit=128', '--tmpfs', '/var/lib/postgresql/data:rw,size=1g,mode=0700',
                   '-p', '127.0.0.1::5432', '-e', 'POSTGRES_PASSWORD', IMAGE, 'postgres',
                   '-c', 'max_wal_size=128MB', '-c', 'min_wal_size=32MB', '-c', 'checkpoint_timeout=30s']
        resources['container'] = run(command, env=env).decode().strip()
        save()
        value = check_owned('container', resources['container'])
        ports = value['NetworkSettings']['Ports']['5432/tcp']
        attached = list(value['NetworkSettings']['Networks'].values())
        if len(ports) != 1 or ports[0]['HostIp'] != '127.0.0.1' or value['HostConfig']['NetworkMode'] == 'host' or value['HostConfig']['Privileged'] or len(attached) != 1 or attached[0]['NetworkID'] != resources['network']:
            raise RuntimeError('postgres-network-policy-mismatch')
        port = int(ports[0]['HostPort'])
        summary['loopbackPort'] = port
        deadline = time.monotonic() + 60
        while True:
            try:
                run(['docker', 'exec', resources['container'], 'pg_isready', '-U', 'postgres'], timeout=5)
                with socket.create_connection(('127.0.0.1', port), timeout=1):
                    pass
                break
            except (RuntimeError, OSError):
                if time.monotonic() >= deadline:
                    raise RuntimeError('postgres-not-ready')
                time.sleep(0.5)
        version = run(['docker', 'exec', resources['container'], 'psql', '-U', 'postgres', '-d', 'postgres', '-Atc', 'SHOW server_version_num']).decode().strip()
        if not version.isdigit() or int(version)//10000 != 17:
            raise RuntimeError('unexpected-postgres-version')
        summary['postgresVersionNum'] = int(version)
        phase = 'go-test'
        go_env = os.environ.copy()
        go_env.pop('STARTER_TEST_POSTGRES_DSN', None)
        go_env['STARTER_TEST_TUNNEL_GRANTS_DSN'] = 'postgres://postgres:'+env['POSTGRES_PASSWORD']+'@127.0.0.1:'+str(port)+'/postgres?sslmode=disable'
        command = ['go', 'test', '-json', '-race', '-count=1', '-run', '^TestPostgresRequiredDMLGrants$', './internal/starter/tunnel']
        with (out / 'go-raw.jsonl').open('wb') as log:
            result = subprocess.run(command, cwd=ROOT/'server', env=go_env, stdout=log, stderr=subprocess.STDOUT, timeout=180)
        raw = (out / 'go-raw.jsonl').read_bytes()
        events = []
        for line in raw.decode(errors='replace').splitlines():
            try:
                events.append(json.loads(line))
            except json.JSONDecodeError:
                pass
        top = [e for e in events if e.get('Test') == 'TestPostgresRequiredDMLGrants' and e.get('Action') in ('pass', 'fail', 'skip')]
        summary.update(testExit=result.returncode, command=command, rawSHA256=hashlib.sha256(raw).hexdigest(),
                       cases=[{'name':e['Test'], 'result':e['Action']} for e in events if 'Test' in e and e.get('Action') in ('pass', 'fail', 'skip')])
        if result.returncode or len(top) != 1 or top[0]['Action'] != 'pass':
            raise RuntimeError('required-grants-case-not-passed')
        summary['status'] = 'passed'
    except Exception as error:
        summary.update(failedPhase=phase, errorType=type(error).__name__)
    finally:
        for kind, name in [('container', container_name), ('network', network_name)]:
            reference = resources[kind]
            try:
                if reference is None:
                    # Intent recovery uses exact unique name + all ownership labels.
                    result = subprocess.run(['docker', 'inspect' if kind == 'container' else 'network', *([] if kind == 'container' else ['inspect']), name],
                                            stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                    if result.returncode:
                        message = result.stderr.decode(errors='replace')
                        absent = ('No such object: '+name) in message if kind == 'container' else ('network '+name+' not found') in message
                        if not absent:
                            raise RuntimeError('cleanup-inspect-unavailable')
                        summary['cleanup'].append({'kind':kind, 'result':'not-created'})
                        continue
                    reference = json.loads(result.stdout)[0]['Id']
                value = check_owned(kind, reference)
                if value['Id'] != reference:
                    raise RuntimeError('resource-ID-mismatch')
                if kind == 'container':
                    run(['docker', 'logs', reference])
                    run(['docker', 'rm', '-f', reference])
                else:
                    run(['docker', 'network', 'rm', reference])
                summary['cleanup'].append({'kind':kind, 'id':reference, 'result':'removed'})
            except Exception as error:
                summary['cleanup'].append({'kind':kind, 'id':reference, 'result':'failed', 'errorType':type(error).__name__})
        save()
        print(json.dumps(summary))
    return 0 if summary['status'] == 'passed' and all(c['result'] != 'failed' for c in summary['cleanup']) else 1


if __name__ == '__main__':
    raise SystemExit(main())
