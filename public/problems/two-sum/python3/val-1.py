import contextlib
import io
import json

#**#
# ^ USER CODE TOKEN - CODE MUST BE PASTED HERE

test_input = ([3, 3], 6, [0, 1])

result = {
    "passed": True,
    "input": [
        { "name": "nums", "value": "[3,3]" },
        { "name": "target", "value": "6" }
    ],
    "output": ""
}

nums, target, expected_output = test_input
with contextlib.redirect_stdout(io.StringIO()):
    user_result = twoSum(nums, target)

result["passed"] = user_result == expected_output
result["output"] = str(user_result)

print(json.dumps(result))
