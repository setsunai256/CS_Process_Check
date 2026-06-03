from backend.app.engines.base_conversion.engine import BaseConversionEngine
from backend.app.engines.hamming.engine import HammingEngine


TASK_ENGINES = {
    "base_conversion": BaseConversionEngine(),
    "hamming" : HammingEngine()
}