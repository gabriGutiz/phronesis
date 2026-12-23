import contextlib
import io
import json

#**#
# ^ USER CODE TOKEN - CODE MUST BE PASTED HERE

test_input = ([2, 7, 11, 15], 9, [0, 1])

result = {
    "passed": True,
    "input": [
        { "name": "nums", "value": "[2,7,11,15]" },
        { "name": "target", "value": "9" }
    ],
    "output": ""
}

nums, target, expected_output = test_input
with contextlib.redirect_stdout(io.StringIO()):
    user_result = twoSum(nums, target)

result["passed"] = user_result == expected_output
result["output"] = str(user_result)

print(json.dumps(result))
