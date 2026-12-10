class Exporter:
    def export(self, rows: list[dict]) -> str:
        raise NotImplementedError("subclasses must implement export()")
