from contextlib import contextmanager

from app.db import migrate


def test_migration_opens_pool_before_using_connection(monkeypatch):
    events = []

    class FakeConnection:
        def execute(self, _schema, *, prepare):
            events.append(("execute", prepare))

    class FakePool:
        def open(self, *, wait):
            events.append(("open", wait))

        @contextmanager
        def connection(self):
            events.append(("connection",))
            yield FakeConnection()

        def close(self):
            events.append(("close",))

    pool = FakePool()
    monkeypatch.setattr(migrate, "get_pool", lambda: pool)

    migrate.main()

    assert events == [
        ("open", True),
        ("connection",),
        ("execute", False),
        ("close",),
    ]
