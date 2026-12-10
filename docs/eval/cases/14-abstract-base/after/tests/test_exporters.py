import pytest

from exporters import CsvExporter, Exporter


def test_csv_export():
    out = CsvExporter().export([{"a": 1, "b": 2}])
    assert out == "a,b\n1,2\n"


def test_base_class_is_abstract():
    with pytest.raises(NotImplementedError):
        Exporter().export([])
